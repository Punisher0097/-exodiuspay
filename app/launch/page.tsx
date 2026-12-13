import type { Metadata } from "next";
import { Nav } from "@/components/home/Nav";
import { Launch } from "@/components/app/Launch";
export const metadata: Metadata = { title: "Launch", description: "Launch a coin on pump.fun whose creator fees go to a Gmail or any email." };
export default function Page() {
  return (
    <><Nav solid /><main id="main" className="min-h-svh pt-24 pb-28 md:pt-28">
      <div className="frame"><div className="mx-auto max-w-[1080px]">
        <h1 className="text-[clamp(28px,3.4vw,36px)] font-semibold tracking-[-0.035em]">Launch a coin</h1>
        <p className="mt-2 text-[15px] text-mist">Pick who gets the creator fees. Every fee the coin earns goes to their Gmail or email.</p>
        <div className="mt-7"><Launch /></div>
      </div></div>
    </main></>
  );
}
