export type GestureMode = "absolute" | "trackpad";

export interface GestureCommand {
  t: "move" | "tap" | "wheel";
  x?: number;
  y?: number;
  dx?: number;
  dy?: number;
  button?: "left" | "right";
  down?: boolean;
}

export interface GesturePointer {
  x: number;
  y: number;
}

export interface GestureState {
  mode: GestureMode;
  cursorX: number;
  cursorY: number;
  pointers: Record<number, GesturePointer>;
  order: number[];
  primary: number | null;
  originX: number;
  originY: number;
  originT: number;
  moved: boolean;
  dragging: boolean;
  pinch: number | null;
  pinchX: number;
  pinchY: number;
  zoom: number;
}

export type GestureEvent =
  | { type: "down" | "move" | "up"; id: number; x: number; y: number; t: number }
  | { type: "mode"; mode: GestureMode };

export interface GestureOutput {
  state: GestureState;
  commands: Array<
    | { t: "move"; x: number; y: number }
    | { t: "tap"; x: number; y: number }
    | { t: "button"; button: "left" | "right"; down: boolean; x: number; y: number }
    | { t: "wheel"; dx: number; dy: number }
  >;
  zoom: number;
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function createGesture(mode: GestureMode = "absolute"): GestureState {
  return {
    mode,
    cursorX: 0.5,
    cursorY: 0.46,
    pointers: {},
    order: [],
    primary: null,
    originX: 0,
    originY: 0,
    originT: 0,
    moved: false,
    dragging: false,
    pinch: null,
    pinchX: 0,
    pinchY: 0,
    zoom: 1,
  };
}

function distance(a: GesturePointer, b: GesturePointer): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function reduceGesture(state: GestureState, event: GestureEvent): GestureOutput {
  const commands: GestureOutput["commands"] = [];
  const next: GestureState = {
    ...state,
    pointers: { ...state.pointers },
    order: [...state.order],
  };

  if (event.type === "mode") {
    next.mode = event.mode;
    return { state: next, commands, zoom: next.zoom };
  }

  if (event.type === "down") {
    next.pointers[event.id] = { x: event.x, y: event.y };
    next.order.push(event.id);
    if (next.order.length === 1) {
      next.primary = event.id;
      next.originX = event.x;
      next.originY = event.y;
      next.originT = event.t;
      next.moved = false;
      next.dragging = false;
      next.pinch = null;
      if (next.mode === "absolute") {
        next.cursorX = clamp(event.x);
        next.cursorY = clamp(event.y);
      }
    } else if (next.order.length === 2) {
      if (next.dragging) {
        commands.push({ t: "button", button: "left", down: false, x: next.cursorX, y: next.cursorY });
        next.dragging = false;
      }
      const [first, second] = next.order;
      const a = first === undefined ? undefined : next.pointers[first];
      const b = second === undefined ? undefined : next.pointers[second];
      next.pinch = a && b ? distance(a, b) : null;
      next.pinchX = a && b ? (a.x + b.x) / 2 : next.pinchX;
      next.pinchY = a && b ? (a.y + b.y) / 2 : next.pinchY;
    }
    return { state: next, commands, zoom: next.zoom };
  }

  if (event.type === "move" && next.pointers[event.id]) {
    next.pointers[event.id] = { x: event.x, y: event.y };
    if (next.order.length >= 2 && next.pinch) {
      const [first, second] = next.order;
      const a = first === undefined ? undefined : next.pointers[first];
      const b = second === undefined ? undefined : next.pointers[second];
      if (!a || !b) return { state: next, commands, zoom: next.zoom };
      const span = Math.max(0.04, distance(a, b));
      const scale = span / next.pinch;
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      if (Math.abs(scale - 1) > 0.08) {
        next.zoom = Math.min(3, Math.max(1, next.zoom * scale));
      } else if (Math.hypot(midX - next.pinchX, midY - next.pinchY) > 0.01) {
        commands.push({ t: "wheel", dx: 0, dy: Math.max(-240, Math.min(240, (next.pinchY - midY) * 900)) });
      }
      next.pinch = span;
      next.pinchX = midX;
      next.pinchY = midY;
      return { state: next, commands, zoom: next.zoom };
    }
    if (next.primary === event.id) {
      const travel = Math.hypot(event.x - next.originX, event.y - next.originY);
      if (travel > 0.012) next.moved = true;
      if (next.mode === "trackpad") {
        next.cursorX = clamp(next.cursorX + (event.x - (state.pointers[event.id]?.x ?? event.x)) * 1.35);
        next.cursorY = clamp(next.cursorY + (event.y - (state.pointers[event.id]?.y ?? event.y)) * 1.35);
      } else {
        next.cursorX = clamp(event.x);
        next.cursorY = clamp(event.y);
      }
      if (next.moved && !next.dragging) {
        next.dragging = true;
        commands.push({ t: "button", button: "left", down: true, x: next.cursorX, y: next.cursorY });
      }
      commands.push({ t: "move", x: next.cursorX, y: next.cursorY });
    }
    return { state: next, commands, zoom: next.zoom };
  }

  if (event.type === "up") {
    delete next.pointers[event.id];
    next.order = next.order.filter((id) => id !== event.id);
    if (next.order.length < 2) next.pinch = null;
    if (next.primary === event.id) {
      if (next.dragging) {
        commands.push({ t: "button", button: "left", down: false, x: next.cursorX, y: next.cursorY });
      } else if (!next.moved && event.t - next.originT >= 450) {
        commands.push({ t: "button", button: "right", down: true, x: next.cursorX, y: next.cursorY });
        commands.push({ t: "button", button: "right", down: false, x: next.cursorX, y: next.cursorY });
      } else if (!next.moved) {
        commands.push({ t: "tap", x: next.cursorX, y: next.cursorY });
      }
      next.primary = next.order[0] ?? null;
      next.dragging = false;
      next.moved = false;
    }
  }

  return { state: next, commands, zoom: next.zoom };
}
