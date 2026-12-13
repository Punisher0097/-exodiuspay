import type { Metadata } from "next";
import { Nav } from "@/components/home/Nav";
import { Explore } from "@/components/app/Explore";
export const metadata: Metadata = { title: "Explore" };
export default function Page() {
  return (<><Nav solid /><main id="main" className="min-h-svh pt-28 pb-28"><div className="frame"><div className="mx-auto max-w-[680px]">
    <p className="t-label">Explore</p><h1 className="t-h2 mt-4">Coins and where their fees go.</h1>
    <p className="t-lead mt-3">Every coin launched with Exodiuspay, and the account its creator fees are booked to.</p>
    <Explore />
  </div></div></main></>);
}
