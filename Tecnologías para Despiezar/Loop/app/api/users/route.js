import { DEMO_USERS, OWNER } from "@/lib/catalog";

// GET /api/users?exclude=a,b  -> suggested accounts to follow
export async function GET(request) {
  const exclude = (new URL(request.url).searchParams.get("exclude") || "").split(",");
  const users = [
    { ...OWNER, avatar: null, followers: 1280, reason: "Creator of the shorts in your feed" },
    ...DEMO_USERS.map((u, i) => ({ ...u, reason: i % 2 ? "Followed by Priya" : "Suggested for you" })),
  ].filter((u) => !exclude.includes(u.handle));
  return Response.json({ users });
}
