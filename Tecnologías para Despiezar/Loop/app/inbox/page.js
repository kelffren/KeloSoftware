import { Suspense } from "react";
import Inbox from "@/components/Inbox";
export const metadata = { title: "Inbox" };
export default function Page() {
  return (
    <Suspense fallback={<div className="absolute inset-0 bg-black" />}>
      <Inbox />
    </Suspense>
  );
}
