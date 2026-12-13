import type { Metadata } from "next";
import { Nav } from "@/components/home/Nav";
import { Footer } from "@/components/home/Footer";
export const metadata: Metadata = { title: "Security", description: "How Exodiuspay signs, verifies and will settle payments." };
const BLOCKS: [string, string][] = [
  ["Two signatures, two jobs", "Your wallet signs every Solana transaction with Ed25519, as the network requires. Exodiuspay additionally signs the payment instruction (amount, asset, recipient, nonce) with ML-DSA-65 (FIPS 204), so the instruction can be verified with a post-quantum scheme. Solana itself is not post-quantum; the ML-DSA layer protects instructions and receipts, not the chain."],
  ["Simulate before you sign", "Every transaction is simulated against the network before your wallet is asked to approve it. If it would fail, you see why and nothing is sent."],
  ["No invented numbers", "Exodiuspay shows prices only when a reliable price source is connected. Today it shows amounts in the asset you send."],
  ["How claims work", "Coins launched with Exodiuspay get a creator wallet held by Exodiuspay; pump.fun pays creator fees there, Exodiuspay collects them and books 100% to the recipient's email address. The recipient signs in with Google or opens a 15-minute sign-in link sent to that address; the claim then binds to that sign-in (Google's stable account id, or the address itself), so the first person to claim locks it to their account. One payout runs at a time per recipient, which blocks double claims and replays. Unclaimed fees stay claimable."],
  ["Keys and custody", "Creator wallet keys are stored only encrypted (AES-256-GCM) with a key that never touches the database. Exodiuspay holds fees until they're claimed, which is why this runs as a beta and will be independently audited. New wallets for recipients are created in their own browser; Exodiuspay never sees those keys."],
  ["Apple Pay and Google Pay", "A Exodiuspay card you add to Apple Pay or Google Pay, funded by your fees, is next. It needs a licensed card issuer, and Exodiuspay won't pretend it exists before then. There is no official way to push money into someone's Apple Cash by phone number, and Google ended peer-to-peer payments in its US app in 2024."],
];
export default function Page() {
  return (
    <><Nav solid /><main id="main" className="pt-28">
      <div className="frame pb-24"><div className="mx-auto max-w-[760px]">
        <p className="t-label">Security</p>
        <h1 className="t-h2 mt-4">Built for the post-quantum era.</h1>
        <p className="t-lead mt-4 max-w-[46ch]">What Exodiuspay signs, what it verifies, and what still has to be built before it can hold anyone&apos;s money.</p>
        <div className="mt-14">
          {BLOCKS.map(([h, p], i) => (
            <section key={h} className="grid gap-3 border-t border-line py-8 md:grid-cols-[56px_220px_1fr]">
              <span className="font-mono text-[12px] text-ash">{String(i + 1).padStart(2, "0")}</span>
              <h2 className="text-[17px] tracking-[-0.02em]">{h}</h2>
              <p className="text-[15px] leading-relaxed text-mist">{p}</p>
            </section>
          ))}
        </div>
      </div></div>
    </main><Footer /></>
  );
}
