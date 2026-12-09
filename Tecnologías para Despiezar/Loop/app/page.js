import { Suspense } from "react";
import Feed, { FeedSkeleton } from "@/components/feed/Feed";

export default function Home() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <Feed />
    </Suspense>
  );
}
