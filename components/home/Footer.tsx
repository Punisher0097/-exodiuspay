import Link from "next/link";
import { Wordmark, X_URL, XIcon } from "@/components/brand/Brand";

export function Footer() {
  return (
    <footer className="border-t border-line pb-24 md:pb-0">
      <div className="frame py-14 grid gap-10 md:grid-cols-[1fr_auto]">
        <div>
          <Wordmark size={20} />
          <p className="mt-4 max-w-[44ch] text-[14px] leading-relaxed text-ash">Payment infrastructure on Solana. Not a bank, not an exchange. Trading happens elsewhere; Exodiuspay moves and routes value.</p>
          <a href={X_URL} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-[14px] text-mist hover:text-porcelain transition-colors"><XIcon size={15} />@useexodiuspay_</a>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-14 gap-y-3 text-[14px]">
          {[["Send", "/app/"], ["Creator Fees", "/app/?mode=fees"], ["Launch", "/launch/"], ["Claim", "/claim/"], ["Activity", "/activity/"], ["Verify", "/verify/"], ["Security", "/security/"], ["Status", "/#status"]].map(([l, h]) => (
            <Link key={l} href={h} className="text-mist hover:text-porcelain transition-colors">{l}</Link>
          ))}
        </nav>
      </div>
      <div className="frame pb-10 text-[12px] text-ash font-mono">© 2026 Exodiuspay · demonstrations are labelled · no investment advice</div>
    </footer>
  );
}
