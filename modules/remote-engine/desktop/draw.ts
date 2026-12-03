import { ORDERS, type DesktopState } from "./model.ts";

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrap(text: string, size: number): string[] {
  const lines: string[] = [];
  for (const raw of text.split("\n")) {
    let line = "";
    for (const word of raw.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (next.length > size) {
        if (line) lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines.slice(-8);
}

export function drawDesktop(ctx: CanvasRenderingContext2D, state: DesktopState, now: number) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const x = (value: number) => value * width;
  const y = (value: number) => value * height;

  const sky = ctx.createLinearGradient(0, 0, width, height);
  sky.addColorStop(0, "#14120e");
  sky.addColorStop(1, "#070706");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(198,161,91,0.16)";
  ctx.lineWidth = 1;
  for (let i = -height; i < width; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + height, height);
    ctx.stroke();
  }

  ctx.fillStyle = "#c6a15b";
  ctx.font = `600 ${Math.round(height * 0.09)}px Fraunces, Georgia, serif`;
  ctx.fillText("KELO", x(0.06), y(0.12));
  ctx.fillStyle = "#a39886";
  ctx.font = `${Math.round(height * 0.028)}px Outfit, sans-serif`;
  ctx.fillText("Business OS", x(0.22), y(0.108));

  if (state.remoteBanner) {
    ctx.fillStyle = "rgba(198,161,91,0.16)";
    roundRect(ctx, x(0.42), y(0.045), x(0.52), y(0.07), 10);
    ctx.fill();
    ctx.fillStyle = "#f3efe6";
    ctx.font = `500 ${Math.round(height * 0.028)}px Outfit, sans-serif`;
    ctx.fillText("SESIÓN REMOTA ACTIVA", x(0.45), y(0.09));
  }

  const notesOn = state.focused === "notes";
  ctx.fillStyle = notesOn ? "#1b1813" : "#12110e";
  roundRect(ctx, x(0.05), y(0.16), x(0.42), y(0.64), 16);
  ctx.fill();
  ctx.strokeStyle = notesOn ? "#c6a15b" : "#2c281f";
  ctx.stroke();
  ctx.fillStyle = "#c6a15b";
  ctx.font = `600 ${Math.round(height * 0.03)}px Fraunces, Georgia, serif`;
  ctx.fillText("Notas", x(0.08), y(0.22));
  ctx.fillStyle = "#f3efe6";
  ctx.font = `${Math.round(height * 0.03)}px Outfit, sans-serif`;
  wrap(state.notes, 24).forEach((line, index) => {
    ctx.fillText(line, x(0.08), y(0.29) + index * Math.round(height * 0.045));
  });

  ctx.fillStyle = state.focused === "orders" ? "#1b1813" : "#12110e";
  roundRect(ctx, x(0.51), y(0.16), x(0.44), y(0.6), 16);
  ctx.fill();
  ctx.strokeStyle = state.focused === "orders" ? "#c6a15b" : "#2c281f";
  ctx.stroke();
  ctx.fillStyle = "#c6a15b";
  ctx.font = `600 ${Math.round(height * 0.03)}px Fraunces, Georgia, serif`;
  ctx.fillText("Pedidos", x(0.54), y(0.22));
  ctx.fillStyle = "#f3efe6";
  ctx.font = `${Math.round(height * 0.03)}px Outfit, sans-serif`;
  ORDERS.slice(state.orderScroll, state.orderScroll + 4).forEach((order, index) => {
    ctx.fillText(order, x(0.54), y(0.3) + index * Math.round(height * 0.07));
  });

  ctx.fillStyle = "#100e0b";
  ctx.fillRect(0, y(0.88), width, y(0.12));
  ctx.fillStyle = "#c6a15b";
  ctx.font = `600 ${Math.round(height * 0.03)}px Outfit, sans-serif`;
  ctx.fillText("KELO", x(0.04), y(0.95));
  const clock = new Date(now);
  const stamp = `${String(clock.getHours()).padStart(2, "0")}:${String(clock.getMinutes()).padStart(2, "0")}`;
  ctx.fillStyle = "#f3efe6";
  ctx.fillText(stamp, x(0.16), y(0.95));
  ctx.fillStyle = state.cutRequested ? "#2c281f" : "#c6a15b";
  roundRect(ctx, x(0.72), y(0.905), x(0.24), y(0.055), 8);
  ctx.fill();
  ctx.fillStyle = "#070706";
  ctx.fillText("Cortar sesión", x(0.75), y(0.942));

  const cx = x(state.cursorX);
  const cy = y(state.cursorY);
  ctx.strokeStyle = "#f3efe6";
  ctx.fillStyle = "#c6a15b";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + 14, cy + 16);
  ctx.lineTo(cx + 6, cy + 16);
  ctx.lineTo(cx + 9, cy + 24);
  ctx.lineTo(cx + 5, cy + 26);
  ctx.lineTo(cx + 2, cy + 17);
  ctx.lineTo(cx, cy + 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
