import { Suspense } from "react";
import Feed, { FeedSkeleton } from "@/components/feed/Feed";
import { SHORTS } from "@/lib/catalog";

export function generateStaticParams() {
  return SHORTS.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const v = SHORTS.find((s) => s.id === id);
  if (!v) return { title: "Video" };
  return {
    title: `${v.caption} (@${v.author})`,
    description: `${v.caption} ${v.hashtags.map((t) => "#" + t).join(" ")}`,
    openGraph: { images: [v.thumbnail], type: "video.other" },
  };
}

export default async function VideoPage({ params }) {
  const { id } = await params;
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <Feed initialId={id} />
    </Suspense>
  );
}
