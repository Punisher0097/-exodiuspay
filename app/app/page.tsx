import type { Metadata } from "next";
import { Nav } from "@/components/home/Nav";
import { AppRoot } from "@/components/app/AppRoot";

export const metadata: Metadata = { title: "Send", description: "Send SOL or USDC to anyone." };
export default function Page() {
  return (<><Nav solid /><main id="main"><AppRoot /></main></>);
}
