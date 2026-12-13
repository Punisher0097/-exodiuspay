import type { Metadata } from "next";
import { Legal } from "@/components/legal/Legal";
export const metadata: Metadata = { title: "Terms", description: "The terms for using Exodiuspay." };
export default function Page() {
  return <Legal label="Terms" title="Terms of use" updated="7 December 2026" blocks={[
    ["Beta", "Exodiuspay is in beta. Use small amounts. Features may change or be paused."],
    ["What Exodiuspay does", "Exodiuspay creates a creator wallet for each coin launched through it, collects the pump.fun creator fees paid to that wallet and books them to the recipient email address chosen at launch. The owner of that address can claim the fees in SOL after signing in."],
    ["Your responsibilities", "You are responsible for the coins you launch, their names, images and descriptions, and for complying with the laws that apply to you. Do not launch coins that impersonate people or brands or infringe anyone's rights."],
    ["Recipients", "Only enter an email address whose owner would expect to receive fees. The first person to sign in with that address binds the claim to their account."],
    ["Risks", "Crypto assets are volatile and transactions on Solana are final. Exodiuspay does not give investment advice and makes no promise about the value of any coin or fee."],
    ["Not available", "Exodiuspay does not issue cards and does not pay out to Apple Pay, Apple Cash, Google Pay or bank accounts. Any such feature shown as coming soon depends on licensed partners."],
    ["Liability", "Exodiuspay is provided as is. To the extent the law allows, we are not liable for losses caused by the blockchain, third-party services such as pump.fun, or misuse of the service."],
  ]} />;
}
