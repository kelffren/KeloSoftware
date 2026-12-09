import { Suspense } from "react";
import Profile from "@/components/Profile";
export const metadata = { title: "Profile" };
export default function Page() {
  return (
    <Suspense fallback={<div className="absolute inset-0 bg-black" />}>
      <Profile />
    </Suspense>
  );
}
