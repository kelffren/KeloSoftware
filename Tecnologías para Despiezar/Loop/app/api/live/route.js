import { DEMO_USERS, LIVE_VIDEO } from "@/lib/catalog";

const LINES = [
  "Hello from Bengaluru!",
  "Is this being recorded?",
  "Great point on adoption",
  "What tools do you recommend for SMEs?",
  "first time catching this live",
  "The Germany angle is so interesting",
  "+1 on starting small",
  "How do you measure ROI here?",
  "love this show",
  "Can you share the slides?",
];
const GIFTS = ["Rose", "Spark", "Lightbulb", "Rocket"];

// GET /api/live -> Server-Sent Events stream simulating a live room:
// `meta` once, then `chat`, `gift` and `viewers` events. Supports Last-Event-ID resume.
export async function GET(request) {
  const lastId = Number(request.headers.get("last-event-id")) || 0;
  const encoder = new TextEncoder();
  let timer;
  let id = lastId;
  let viewers = 1180 + Math.floor(Math.random() * 300);
  const stream = new ReadableStream({
    start(controller) {
      const send = (event, data) => {
        id += 1;
        controller.enqueue(encoder.encode(`id: ${id}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };
      controller.enqueue(encoder.encode("retry: 3000\n\n"));
      send("meta", { video: LIVE_VIDEO, title: "Live: AI adoption Q&A", host: "suhasbhairav" });
      const tick = () => {
        const u = DEMO_USERS[Math.floor(Math.random() * DEMO_USERS.length)];
        const r = Math.random();
        if (r < 0.12) send("gift", { user: u.name, avatar: u.avatar, gift: GIFTS[Math.floor(Math.random() * GIFTS.length)] });
        else send("chat", { user: u.name, avatar: u.avatar, text: LINES[Math.floor(Math.random() * LINES.length)] });
        viewers = Math.max(900, viewers + Math.floor(Math.random() * 41) - 18);
        send("viewers", { count: viewers });
        timer = setTimeout(tick, 900 + Math.random() * 1600);
      };
      timer = setTimeout(tick, 400);
      request.signal.addEventListener("abort", () => {
        clearTimeout(timer);
        try { controller.close(); } catch {}
      });
    },
    cancel() {
      clearTimeout(timer);
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
