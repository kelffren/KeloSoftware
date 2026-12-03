export type InputCommand =
  | { t: "move"; x: number; y: number; seq: number }
  | { t: "button"; button: "left" | "right" | "middle"; down: boolean; x: number; y: number; seq: number }
  | { t: "wheel"; dx: number; dy: number; seq: number }
  | { t: "key"; code: string; down: boolean; seq: number }
  | { t: "tap"; x: number; y: number; seq: number }
  | { t: "quality"; profile: "mvp" | "hd" | "full"; seq: number }
  | { t: "ping"; id: string; t0: number; seq: number }
  | { t: "pong"; id: string; t0: number; seq: number };

const KEY = /^(?:[a-z0-9 ]|Backspace|Enter|Space|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/;

function unit(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

function seq(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 1e15;
}

function clampedWheel(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= -240 && value <= 240;
}

export function parseInput(raw: unknown): InputCommand | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const command = raw as Record<string, unknown>;
  if (!seq(command.seq)) return null;

  if (command.t === "move" && unit(command.x) && unit(command.y)) {
    return { t: "move", x: command.x, y: command.y, seq: command.seq };
  }
  if (
    command.t === "button" &&
    (command.button === "left" || command.button === "right" || command.button === "middle") &&
    typeof command.down === "boolean" &&
    unit(command.x) &&
    unit(command.y)
  ) {
    return {
      t: "button",
      button: command.button,
      down: command.down,
      x: command.x,
      y: command.y,
      seq: command.seq,
    };
  }
  if (command.t === "wheel" && clampedWheel(command.dx) && clampedWheel(command.dy)) {
    return { t: "wheel", dx: command.dx, dy: command.dy, seq: command.seq };
  }
  if (command.t === "key" && typeof command.code === "string" && KEY.test(command.code) && typeof command.down === "boolean") {
    return { t: "key", code: command.code, down: command.down, seq: command.seq };
  }
  if (command.t === "tap" && unit(command.x) && unit(command.y)) {
    return { t: "tap", x: command.x, y: command.y, seq: command.seq };
  }
  if (command.t === "quality" && (command.profile === "mvp" || command.profile === "hd" || command.profile === "full")) {
    return { t: "quality", profile: command.profile, seq: command.seq };
  }
  if (
    (command.t === "ping" || command.t === "pong") &&
    typeof command.id === "string" &&
    /^[a-f0-9]{4,32}$/.test(command.id) &&
    typeof command.t0 === "number" &&
    Number.isFinite(command.t0)
  ) {
    return { t: command.t, id: command.id, t0: command.t0, seq: command.seq };
  }
  return null;
}

export function createInputGate(options?: { now?: () => number; maxPerSecond?: number }) {
  const now = options?.now ?? (() => Date.now());
  const maxPerSecond = options?.maxPerSecond ?? 120;
  let stamps: number[] = [];
  return {
    accept(raw: unknown): InputCommand | null {
      const command = parseInput(raw);
      if (!command) return null;
      const time = now();
      stamps = stamps.filter((stamp) => time - stamp < 1000);
      if (stamps.length >= maxPerSecond) return null;
      stamps.push(time);
      return command;
    },
  };
}
