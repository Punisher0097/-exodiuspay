import type { Metadata } from "next";
import { Nav } from "@/components/home/Nav";
import { Claim } from "@/components/app/Claim";
export const metadata: Metadata = { title: "Claim", description: "Claim creator fees sent to your Gmail or any email address, in SOL." };
export default function Page() { return (<><Nav solid /><main id="main" className="min-h-svh pt-28 pb-28"><div className="frame"><Claim /></div></main></>); }
