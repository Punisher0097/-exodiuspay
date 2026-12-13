import { Nav } from "@/components/home/Nav";
import { Hero } from "@/components/home/Hero";
import { PhoneStory } from "@/components/home/PhoneStory";
import { TokenPanel } from "@/components/home/TokenPanel";
import { Footer } from "@/components/home/Footer";

// Honest status: what works today and what depends on partners or audits.
const LIVE = [
  ["Send to a Solana wallet", "SOL and USDC, signed in your wallet, simulated first, settled on-chain."],
  ["Launch with fees to any email", "Exodiuspay holds the coin's creator wallet, collects pump.fun creator fees and books 100% to the recipient."],
  ["Claim with Google or an email link", "Sign in, receive in SOL. No wallet needed beforehand — create one on the spot. Beta."],
  ["Post-quantum receipts", "Every launch, fee credit and payout is signed with ML-DSA-65 and publicly verifiable."],
];
const NEXT = [
  ["Apple Pay and Google Pay cards", "A Exodiuspay card in your phone's wallet, funded by your fees. Needs a licensed card partner."],
  ["Bank and Apple Cash payouts", "Only through licensed payout providers, in supported regions."],
  ["X accounts as recipients", "Sign in with X, claim the same way."],
];

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <PhoneStory />
        <TokenPanel />
        <section id="status" className="relative border-t border-line bg-ink">
          <div className="frame py-24 md:py-32 grid gap-14 md:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="t-label">Status</p>
              <h2 className="t-h2 mt-5 max-w-[12ch]">Built in the open.</h2>
              <p className="t-lead mt-5 max-w-[36ch]">No invented numbers, partners or certifications. Here is exactly what runs today.</p>
            </div>
            <div className="grid gap-12 sm:grid-cols-2">
              {[["Live", LIVE], ["In development", NEXT]].map(([h, list]) => (
                <div key={h as string}>
                  <p className="t-label">{h as string}</p>
                  <ul className="mt-5">
                    {(list as string[][]).map(([t, d]) => (
                      <li key={t} className="border-t border-line py-5">
                        <p className="text-[16px] tracking-[-0.01em]">{t}</p>
                        <p className="mt-1.5 text-[14px] leading-relaxed text-ash">{d}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
