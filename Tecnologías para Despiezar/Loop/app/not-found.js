import Link from "next/link";
export default function NotFound() {
  return (
    <div className="absolute inset-0 bottom-16 grid place-items-center bg-black px-10 text-center">
      <div>
        <p className="text-[18px] font-bold">Page not found</p>
        <p className="mt-2 text-[14px] text-[#8A8A8A]">This video or page isn&apos;t available.</p>
        <Link href="/" className="mt-4 inline-block rounded-[4px] bg-[#FE2C55] px-6 py-2.5 text-[15px] font-semibold text-white no-underline">Go to For You</Link>
      </div>
    </div>
  );
}
