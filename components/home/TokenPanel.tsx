"use client";

import { useEffect, useState } from "react";
import { Copy, Check } from "lucide-react";
import { Symbol } from "@/components/brand/Brand";

// $EXODIUSPAY on the homepage: address, live market stats from DexScreener's public
// API, a chart embed and a buy link. Before launch (no mint set) it shows the
// same layout in a "coming soon" state, with no invented numbers.

const MINT = process.env.NEXT_PUBLIC_QPAY_MINT || "3dMbhBkSWMQkhtPViPUikMq6Sy6pJa1x76egPLJcpump";
const TICKER = process.env.NEXT_PUBLIC_QPAY_TICKER || "EXODIUSPAY";

type Stats = { price?: number; mcap?: number; vol?: number; change?: number; pair?: string };

const usd = (n?: number) => {
  if (n == null || !isFinite(n)) return "—";
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  if (n >= 0.01) return `$${n.toFixed(2)}`;
  return `$${n.toExponential(2)}`;
};

export function TokenPanel() {
  const [s, setS] = useState<Stats | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!MINT) return;
    let stop = false;
    const load = async () => {
      try {
        const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${MINT}`);
        const j = await r.json();
        const p = (j.pairs || []).sort((a: { liquidity?: { usd?: number } }, b: { liquidity?: { usd?: number } }) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
        if (!stop && p) setS({ price: Number(p.priceUsd), mcap: p.marketCap ?? p.fdv, vol: p.volume?.h24, change: p.priceChange?.h24, pair: p.pairAddress });
      } catch { /* keep last values */ }
    };
    load();
    const id = setInterval(load, 30000);
    return () => { stop = true; clearInterval(id); };
  }, []);

  const live = !!MINT;
  const copy = async () => { if (!MINT) return; await navigator.clipboard.writeText(MINT); setCopied(true); setTimeout(() => setCopied(false), 1400); };
  const change = s?.change;

  return (
    <section id="token" className="relative border-t border-line bg-ink">
      <div className="frame py-20 md:py-28">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <p className="t-label">The coin</p>
            <h2 className="t-h2 mt-5 max-w-[12ch]">${TICKER}.</h2>
            <p className="t-lead mt-5 max-w-[38ch]">Exodiuspay&apos;s own coin on pump.fun. Its creator fees run through the same rails as everyone else&apos;s, every record signed and checkable.</p>
          </div>

          <div className="overflow-hidden rounded-[24px] border border-line bg-ink-2">
            <div className="p-5 sm:p-6">
              <div className="flex items-center gap-4">
                <span className="grid size-14 shrink-0 place-items-center rounded-[16px] bg-black text-porcelain ring-1 ring-line"><Symbol size={30} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[22px] font-semibold tracking-[-0.03em]">${TICKER}</p>
                  <p className="text-[14px] text-mist">Exodiuspay&apos;s own coin</p>
                </div>
                <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] ${live ? "bg-[#7fa38c]/15 text-[#9fd0ae]" : "bg-raised text-mist"}`}>
                  <span className={`size-1.5 rounded-full ${live ? "bg-[#9fd0ae]" : "bg-ash"}`} />{live ? "Live" : "Coming soon"}
                </span>
              </div>

              <button type="button" onClick={copy} disabled={!live} aria-label="Copy contract address"
                className="mt-5 flex w-full items-center gap-3 rounded-full border border-line px-4 py-3 text-left font-mono text-[13px] text-mist disabled:cursor-default">
                <span className="min-w-0 flex-1 truncate">{live ? MINT : "Contract address appears at launch"}</span>
                {live && (copied ? <Check size={16} /> : <Copy size={16} />)}
              </button>

              <div className="mt-4 grid grid-cols-2 gap-3">
                {[["Price", usd(s?.price)], ["Market cap", usd(s?.mcap)], ["24h volume", usd(s?.vol)]].map(([k, v]) => (
                  <div key={k} className="rounded-[16px] border border-line p-4"><p className="text-[13px] text-mist">{k}</p><p className="num mt-1.5 text-[20px] font-medium">{v}</p></div>
                ))}
                <div className="rounded-[16px] border border-line p-4"><p className="text-[13px] text-mist">24h</p>
                  <p className={`num mt-1.5 text-[20px] font-medium ${change == null ? "" : change >= 0 ? "text-[#9fd0ae]" : "text-[#e08f8f]"}`}>{change == null ? "—" : `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`}</p></div>
              </div>

              <div className="mt-5 flex items-center gap-2">
                {[["pump.fun", `https://pump.fun/coin/${MINT}`, "P"], ["Solscan", `https://solscan.io/token/${MINT}`, "S"], ["DexScreener", `https://dexscreener.com/solana/${MINT}`, "D"]].map(([n, href, l]) => (
                  live ? <a key={n} href={href} target="_blank" rel="noreferrer" aria-label={n} title={n} className="grid size-11 place-items-center rounded-full border border-line font-mono text-[13px] text-mist [@media(hover:hover)]:hover:text-porcelain">{l}</a>
                    : <span key={n} aria-hidden="true" className="grid size-11 place-items-center rounded-full border border-line font-mono text-[13px] text-ash/60">{l}</span>
                ))}
                {live
                  ? <a href={`https://axiom.trade/t/${MINT}`} target="_blank" rel="noreferrer" className="btn btn-primary ml-auto">Buy ${TICKER}</a>
                  : <span className="btn btn-quiet ml-auto pointer-events-none opacity-60">Buy ${TICKER}</span>}
              </div>
            </div>

            <div className="border-t border-line bg-[#0a0a0c]">
              {live
                ? <iframe title={`$${TICKER} chart`} loading="lazy" className="block h-[420px] w-full"
                    src={`https://dexscreener.com/solana/${s?.pair || MINT}?embed=1&loadChartSettings=0&trades=0&tabs=0&info=0&chartLeftToolbar=0&chartTheme=dark&theme=dark&chartStyle=1&chartType=usd&interval=15`} />
                : <div className="grid h-[260px] place-items-center text-[14px] text-ash">Live chart appears at launch</div>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
