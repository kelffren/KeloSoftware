import { CreatorProfile } from "@/components/Profile";
import { DEMO_USERS, OWNER, findUser } from "@/lib/catalog";

export function generateStaticParams() {
  return [OWNER.handle, ...DEMO_USERS.map((u) => u.handle)].map((handle) => ({ handle }));
}

export async function generateMetadata({ params }) {
  const { handle } = await params;
  const u = findUser(handle);
  return { title: u ? `${u.name} (@${u.handle})` : "Account" };
}

export default async function Page({ params }) {
  const { handle } = await params;
  return <CreatorProfile handle={handle} />;
}
