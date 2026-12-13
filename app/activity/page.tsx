import type { Metadata } from "next";
import { Nav } from "@/components/home/Nav";
import { ActivityList } from "@/components/app/ActivityList";
export const metadata: Metadata = { title: "Activity" };
export default function Page() {
  return (
    <><Nav solid /><main id="main" className="min-h-svh pt-28 pb-28">
      <div className="frame"><div className="mx-auto max-w-[620px]">
        <p className="t-label">Activity</p>
        <h1 className="t-h2 mt-4">Receipts</h1>
        <p className="t-lead mt-3">Payments and distributions made from this browser. Every entry links to the confirmed transaction.</p>
        <ActivityList />
      </div></div>
    </main></>
  );
}
