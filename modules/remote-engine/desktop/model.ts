import type { InputCommand } from "../protocol/input.ts";

export const ORDERS = [
  "Oud Noir — 2",
  "Musk Imperial — 1",
  "Amber Room — 4",
  "Rose Sahara — 1",
  "Saffron Gold — 3",
  "Cedar Quiet — 2",
  "Neroli Night — 1",
  "Leather Atelier — 2",
] as const;

export type FocusTarget = "notes" | "orders" | null;

export interface DesktopState {
  cursorX: number;
  cursorY: number;
  leftDown: boolean;
  rightDown: boolean;
  focused: FocusTarget;
  notes: string;
  orderScroll: number;
  clicks: number;
  rightClicks: number;
  remoteBanner: boolean;
  cutRequested: boolean;
}

export function createDesktop(): DesktopState {
  return {
    cursorX: 0.5,
    cursorY: 0.46,
    leftDown: false,
    rightDown: false,
    focused: "notes",
    notes: "Nota de sesión\n",
    orderScroll: 0,
    clicks: 0,
    rightClicks: 0,
    remoteBanner: true,
    cutRequested: false,
  };
}

export function hitTarget(x: number, y: number): "notes" | "orders" | "stop" | "desktop" {
  if (x >= 0.72 && x <= 0.96 && y >= 0.9 && y <= 0.985) return "stop";
  if (x >= 0.05 && x <= 0.47 && y >= 0.16 && y <= 0.8) return "notes";
  if (x >= 0.51 && x <= 0.95 && y >= 0.16 && y <= 0.76) return "orders";
  return "desktop";
}

function clampScroll(value: number): number {
  return Math.max(0, Math.min(ORDERS.length - 4, value));
}

function typeIntoNotes(notes: string, code: string): string {
  let next = notes;
  if (code === "Backspace") next = [...next].slice(0, -1).join("");
  else if (code === "Enter") next += "\n";
  else if (code === "Space" || code === " ") next += " ";
  else if (code.length === 1) next += code;
  return next.slice(0, 420);
}

export function applyCommand(state: DesktopState, command: InputCommand): DesktopState {
  if (state.cutRequested) return state;
  if (command.t === "move") {
    return { ...state, cursorX: command.x, cursorY: command.y };
  }
  if (command.t === "wheel") {
    const overOrders = hitTarget(state.cursorX, state.cursorY) === "orders" || state.focused === "orders";
    if (!overOrders) return state;
    const direction = command.dy === 0 ? 0 : command.dy > 0 ? 1 : -1;
    return { ...state, focused: "orders", orderScroll: clampScroll(state.orderScroll + direction) };
  }
  if (command.t === "key") {
    if (!command.down || state.focused !== "notes") return state;
    return { ...state, notes: typeIntoNotes(state.notes, command.code) };
  }
  if (command.t === "tap" || (command.t === "button" && command.down && command.button === "left")) {
    const x = command.t === "tap" ? command.x : command.x;
    const y = command.t === "tap" ? command.y : command.y;
    const target = hitTarget(x, y);
    if (target === "stop") return { ...state, cursorX: x, cursorY: y, cutRequested: true, leftDown: false };
    return {
      ...state,
      cursorX: x,
      cursorY: y,
      leftDown: command.t === "button",
      focused: target === "notes" || target === "orders" ? target : state.focused,
      clicks: state.clicks + 1,
    };
  }
  if (command.t === "button" && !command.down && command.button === "left") {
    return { ...state, cursorX: command.x, cursorY: command.y, leftDown: false };
  }
  if (command.t === "button" && command.button === "right" && command.down) {
    return {
      ...state,
      cursorX: command.x,
      cursorY: command.y,
      rightDown: true,
      rightClicks: state.rightClicks + 1,
      focused: "notes",
      notes: typeIntoNotes(state.notes, "Enter"),
    };
  }
  if (command.t === "button" && command.button === "right" && !command.down) {
    return { ...state, rightDown: false, cursorX: command.x, cursorY: command.y };
  }
  return state;
}
