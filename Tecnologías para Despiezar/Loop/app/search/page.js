import { Suspense } from "react";
import Search from "@/components/Search";
export const metadata = { title: "Search" };
export default function Page() {
  return (
    <Suspense fallback={<div className="absolute inset-0 bg-black" />}>
      <Search />
    </Suspense>
  );
}
