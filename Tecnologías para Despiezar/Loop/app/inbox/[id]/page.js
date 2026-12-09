import { Thread } from "@/components/Inbox";

export function generateStaticParams() {
  return ["priya", "leo", "hana", "marco"].map((id) => ({ id }));
}
export const metadata = { title: "Messages" };

export default async function Page({ params }) {
  const { id } = await params;
  return <Thread id={id} />;
}
