"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { signIn, signOut } from "next-auth/react";
import { Keypair, PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import { routePaths, TAIL_END } from "@/components/brand/Brand";

// Claim: sign in with the Google or Apple account the fees were routed to,
// see what's waiting, and receive it in SOL — to your own wallet or to a new
// one created right here in your browser (Exodiuspay never sees its key).

const ease = [0.23, 1, 0.32, 1] as const;
type Item = { coinId: string; name: string; symbol: string; mint: string | null; credited: number; paid: number; claimable: number };
type State = { loading: true } | { loading: false; signedIn: false; error?: string } | { loading: false; signedIn: true; email: string; provider: string; items: Item[] };
const sol = (l: number) => (l / 1e9).toLocaleString("en-US", { maximumFractionDigits: 6 });

function Seal({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className="mx-auto h-[150px] w-[150px] text-silver" fill="none" aria-hidden="true">
      {routePaths().map((d, i) => (
        <motion.path key={i} d={d} stroke="currentColor" strokeWidth={0.6 + (2 - i) * 0.15} strokeLinecap="round" initial={false}
          animate={{ pathLength: open ? 1 : 0.86, rotate: open ? 0 : (i - 1) * 24, opacity: 1 - i * 0.15 }} style={{ originX: "15px", originY: "15px" }} transition={{ duration: 0.9, ease, delay: i * 0.06 }} />
      ))}
      <motion.circle cx={TAIL_END.x} cy={TAIL_END.y} r={0.9} fill="currentColor" initial={false} animate={{ opacity: open ? 1 : 0 }} />
    </svg>
  );
}

export function Claim() {
  const [s, setS] = useState<State>({ loading: true });
  const [dest, setDest] = useState("");
  const [fresh, setFresh] = useState<{ pub: string; secret: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [results, setResults] = useState<{ coin: string; lamports: number; sig?: string; record?: string; error?: string }[] | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/claim/");
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) setS({ loading: false, signedIn: false });
    else if (!r.ok) setS({ loading: false, signedIn: false, error: j.error || "Exodiuspay's claim service isn't reachable right now." });
    else setS({ loading: false, signedIn: true, ...j });
  }, []);
  useEffect(() => {
    // arriving from the emailed link: exchange its token for a session
    const token = new URLSearchParams(location.search).get("token");
    if (token) { history.replaceState(null, "", "/claim/"); signIn("email-link", { token, redirectTo: "/claim/" }); return; }
    load();
  }, [load]);
  const [mail, setMail] = useState("");
  const [mailState, setMailState] = useState<"" | "sending" | "sent">("");
  const sendLink = async () => {
    setErr(""); setMailState("sending");
    const r = await fetch("/api/email-link/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: mail }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) setMailState("sent"); else { setErr(j.error || "Could not send the link."); setMailState(""); }
  };

  const total = s.loading || !s.signedIn ? 0 : s.items.reduce((a, i) => a + i.claimable, 0);
  const destination = fresh ? fresh.pub : dest.trim();
  let validDest = false; try { if (destination) { new PublicKey(destination); validDest = true; } } catch {}

  const claim = async () => {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/claim/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ destination }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      setResults(j.results); await load();
    } catch (e) { setErr((e as Error).message || "Claim failed."); } finally { setBusy(false); }
  };

  const newWallet = () => {
    const k = Keypair.generate();
    setFresh({ pub: k.publicKey.toBase58(), secret: bs58.encode(k.secretKey) }); setSaved(false);
  };

  return (
    <div className="mx-auto max-w-[460px] text-center">
      <p className="t-label">Claim</p>
      <h1 className="t-h2 mt-5">Someone sent you something.</h1>
      <div className="mt-10"><Seal open={!!results?.some((r) => r.sig)} /></div>

      {s.loading ? <div className="mt-10 h-24" /> : !s.signedIn ? (
        <div className="mt-10">
          <p className="t-lead">Sign in with the account the fees were sent to. No wallet needed.</p>
          {s.error && <p className="mt-4 text-[13px] text-[#d6a98a]">{s.error}</p>}
          <div className="mt-8 grid gap-3">
            <button type="button" onClick={() => signIn("google", { redirectTo: "/claim/" })} className="btn btn-primary !h-[52px]">Continue with Google</button>
            <div className="flex items-center gap-3 py-1 text-[12px] text-ash"><span className="h-px flex-1 bg-line" />or any email, incl. iCloud<span className="h-px flex-1 bg-line" /></div>
            {mailState === "sent" ? (
              <p className="text-[15px] text-mist">Check {mail}. The link works for 15 minutes.</p>
            ) : (
              <div className="flex gap-2">
                <input type="email" value={mail} onChange={(e) => setMail(e.target.value.trim())} placeholder="you@icloud.com" aria-label="Your email" autoCapitalize="none" autoCorrect="off" enterKeyHint="send" autoComplete="email" className="field" />
                <button type="button" onClick={sendLink} disabled={!/\S+@\S+\.\S+/.test(mail) || mailState === "sending"} className="btn btn-quiet !h-12 shrink-0">{mailState === "sending" ? "…" : "Email me a link"}</button>
              </div>
            )}
            {err && <p className="text-[13px] text-[#d6a98a]">{err}</p>}
          </div>
          <p className="mt-5 text-[12px] leading-relaxed text-ash">Use the address the fees were sent to.</p>
        </div>
      ) : (
        <div className="mt-8 text-left">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-mist truncate">{s.email} · {s.provider === "google" ? "Google" : s.provider === "apple" ? "Apple" : "email link"}</span>
            <button type="button" onClick={() => signOut({ redirectTo: "/claim/" })} className="text-ash hover:text-porcelain">Sign out</button>
          </div>
          <div className="mt-6 text-center">
            <p className="num text-[60px] font-semibold tracking-[-0.06em] leading-none">{sol(total)}<span className="ml-2 text-[18px] text-mist">SOL</span></p>
            <p className="mt-2 text-[14px] text-ash">{s.items.length ? `From ${s.items.length} coin${s.items.length > 1 ? "s" : ""} routed to you` : "Nothing routed to this address yet."}</p>
          </div>
          {!!s.items.length && (
            <ul className="mt-6">
              {s.items.map((i) => (
                <li key={i.coinId} className="flex items-center justify-between border-t border-line py-3 text-[14px]">
                  <span>{i.name} <span className="text-ash">${i.symbol}</span></span>
                  <span className="num text-mist">{sol(i.claimable)} SOL</span>
                </li>
              ))}
            </ul>
          )}

          {total > 0 && (
            <div className="plate mt-6 p-4">
              <p className="t-label">Receive in SOL to</p>
              <AnimatePresence mode="wait" initial={false}>
                {fresh ? (
                  <motion.div key="new" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3">
                    <p className="text-[13px] text-mist">Your new wallet. Save this secret key now — import it into Phantom or Solflare. Exodiuspay never sees it and can&apos;t recover it.</p>
                    <p className="mt-3 rounded-[10px] bg-ink p-3 font-mono text-[11.5px] break-all text-porcelain shadow-[inset_0_0_0_1px_#26262a]">{fresh.secret}</p>
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => navigator.clipboard.writeText(fresh.secret)} className="btn btn-sm btn-quiet">Copy key</button>
                      <a className="btn btn-sm btn-quiet" download="exodiuspay-wallet.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(`Address: ${fresh.pub}\nSecret key (base58): ${fresh.secret}\n`)}`}>Download</a>
                      <button type="button" onClick={() => setFresh(null)} className="btn btn-sm btn-quiet">Use my wallet</button>
                    </div>
                    <label className="mt-3 flex items-center gap-2 text-[13px] text-mist"><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> I saved the secret key</label>
                  </motion.div>
                ) : (
                  <motion.div key="own" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3">
                    <input value={dest} onChange={(e) => setDest(e.target.value)} placeholder="Your Solana address" aria-label="Your Solana address" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="field font-mono text-[13px]" />
                    <button type="button" onClick={newWallet} className="mt-3 text-[13px] text-mist underline">No wallet? Create one here</button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <div className="mt-6" aria-live="polite">
            {err && <p className="mb-3 text-[13px] text-[#d6a98a]">{err}</p>}
            {results?.map((r) => (
              <p key={r.coin + (r.sig || "")} className={`mb-2 text-[13px] ${r.sig ? "text-ok" : "text-[#d6a98a]"}`}>
                {r.sig ? <>Sent {sol(r.lamports)} SOL · <a className="underline" href={`https://solscan.io/tx/${r.sig}`} target="_blank" rel="noreferrer">transaction</a> · <Link className="underline" href={`/verify/?id=${r.record}`}>post-quantum receipt</Link></> : r.error}
              </p>
            ))}
            {total > 0 && <button type="button" onClick={claim} disabled={busy || !validDest || (!!fresh && !saved)} className="btn btn-primary w-full !h-[52px]">{busy ? "Sending…" : `Claim ${sol(total)} SOL`}</button>}
          </div>
        </div>
      )}
      <p className="mt-10 text-[12px] leading-relaxed text-ash">Payouts are in SOL. Apple Pay and Google Pay cards come later through a licensed card partner. Every payout is signed with ML-DSA-65. <Link href="/security/" className="underline">How it works</Link></p>
    </div>
  );
}
