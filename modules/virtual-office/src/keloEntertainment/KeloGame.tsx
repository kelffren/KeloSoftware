import { useEffect, useRef } from "react";

/** Original one-screen game. Nothing is loaded from another site. */
export function KeloGame() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const width = canvas.width, height = canvas.height;
    let x = width / 2, score = 0, running = true, frame = 0;
    const gems = [{ x: 40, y: 0, v: 1.4 }];
    const keys = new Set<string>();
    const down = (event: KeyboardEvent) => { keys.add(event.key.toLowerCase()); };
    const up = (event: KeyboardEvent) => { keys.delete(event.key.toLowerCase()); };
    const move = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      x = ((clientX - rect.left) / rect.width) * width;
    };
    const pointer = (event: PointerEvent) => move(event.clientX);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    canvas.addEventListener("pointerdown", pointer);
    canvas.addEventListener("pointermove", pointer);
    const tick = () => {
      if (!running) return;
      frame = requestAnimationFrame(tick);
      if (keys.has("arrowleft") || keys.has("a")) x -= 4;
      if (keys.has("arrowright") || keys.has("d")) x += 4;
      x = Math.max(16, Math.min(width - 16, x));
      if (frame % 70 === 0) gems.push({ x: 20 + Math.random() * (width - 40), y: -10, v: 1.2 + Math.random() * 1.6 });
      ctx.fillStyle = "#07060c";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#c6a15b";
      ctx.beginPath();
      ctx.moveTo(x, height - 28);
      ctx.lineTo(x + 14, height - 14);
      ctx.lineTo(x, height - 4);
      ctx.lineTo(x - 14, height - 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f4efe4";
      for (const gem of gems) {
        gem.y += gem.v;
        ctx.fillRect(gem.x, gem.y, 8, 8);
        if (gem.y > height - 30 && Math.abs(gem.x - x) < 18) { score += 1; gem.y = height + 40; }
      }
      ctx.font = "16px system-ui";
      ctx.fillText(String(score), 12, 24);
    };
    frame = requestAnimationFrame(tick);
    return () => { running = false; cancelAnimationFrame(frame); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); canvas.removeEventListener("pointerdown", pointer); canvas.removeEventListener("pointermove", pointer); };
  }, []);
  return <canvas ref={ref} className="kelo-game" width={640} height={360} aria-label="Juego KELO" />;
}
