"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
type Coin = { id: string; created_at: string; name: string; symbol: string; image_url: string | null; mint: string | null; recipient_provider: string; recipient_masked: string };
export function Explore() {
  const [coins, setCoins] = useState<Coin[] | null>(null);
  useEffect(() => { fetch("/api/coins/").then((r) => r.json()).then((j) => setCoins(j.coins ?? [])).catch(() => setCoins([])); }, []);
  if (!coins) return <div className="mt-10 h-40" />;
  if (!coins.length) return (
    <div className="mt-10 border-t border-line pt-8">
      <p className="text-[16px]">No coins yet.</p>
      <p className="mt-2 text-[14px] text-ash">The first coin launched here appears with its fee recipient.</p>
      <Link href="/launch/" className="btn btn-primary mt-6">Launch a coin</Link>
    </div>
  );
  return (
    <ul className="mt-10">
      {coins.map((c) => (
        <li key={c.id} className="grid grid-cols-[48px_1fr_auto] items-center gap-4 border-t border-line py-4">
          <span className="size-12 overflow-hidden rounded-[12px] bg-raised">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.image_url ? <img src={c.image_url} alt="" width={48} height={48} loading="lazy" className="size-full object-cover" />
              : <span className="grid size-full place-items-center text-[13px] font-medium text-ash">{c.symbol.slice(0, 2)}</span>}
          </span>
          <div className="min-w-0">
            <p className="text-[16px] truncate">{c.name} <span className="text-ash">${c.symbol}</span></p>
            <p className="mt-1 text-[13px] text-ash">Fees → {c.recipient_masked} · {c.recipient_provider === "google" ? "Google" : "email"}</p>
          </div>
          {c.mint && <a href={`https://pump.fun/coin/${c.mint}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-quiet">pump.fun</a>}
        </li>
      ))}
    </ul>
  );
}
