import type { Metadata } from "next";
import { Nav } from "@/components/home/Nav";
import { Verify } from "@/components/app/Verify";
export const metadata: Metadata = { title: "Verify a receipt" };
export default function Page() {
  return (<><Nav solid /><main id="main" className="min-h-svh pt-28 pb-28"><div className="frame"><div className="mx-auto max-w-[560px]">
    <p className="t-label">Verify</p><h1 className="t-h2 mt-4">Check any Exodiuspay receipt.</h1>
    <p className="t-lead mt-3">Every launch, fee credit and payout is signed with ML-DSA-65. Paste a receipt id to verify it.</p>
    <div className="mt-10"><Verify /></div>
  </div></div></main></>);
}
