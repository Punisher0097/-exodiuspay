"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram, Transaction, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Wallets } from "./WalletProvider";
import { ConnectButton } from "./App";

// Launch a coin whose creator fees belong to someone's Google or Apple
// account. Exodiuspay creates the coin's creator wallet; pump.fun pays the fees
// there; Exodiuspay collects them and books 100% to the recipient, who claims in
// SOL after signing in. The launcher only pays pump.fun's launch cost.

const ease = [0.23, 1, 0.32, 1] as const;
type Step = "form" | "preparing" | "fund" | "launching" | "live" | "error";

function Seg({ value, onChange }: { value: "google" | "email"; onChange: (v: "google" | "email") => void }) {
  return (
    <div className="seg w-full !grid-cols-2" role="group" aria-label="Recipient account">
      {(["google", "email"] as const).map((v) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
          {value === v && <motion.span layoutId="prov" className="seg-thumb" transition={{ type: "spring", duration: 0.32, bounce: 0.12 }} />}
          {v === "google" ? "Gmail" : "Any email · iCloud"}
        </button>
      ))}
    </div>
  );
}

function LaunchInner() {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const [f, setF] = useState({ name: "", symbol: "", description: "", email: "", twitter: "" });
  const [provider, setProvider] = useState<"google" | "email">("google");
  const [image, setImage] = useState<File | null>(null);
  const [devBuy, setDevBuy] = useState("0");
  const [step, setStep] = useState<Step>("form");
  const [err, setErr] = useState("");
  const [res, setRes] = useState<{ id: string; creator: string; mint: string; fundLamports: number; sig?: string } | null>(null);
  const preview = useMemo(() => (image ? URL.createObjectURL(image) : ""), [image]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  // Keep the draft: a phone hops into the wallet app's browser to connect, which reloads the page.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    (async () => {
      try {
        const m = location.hash.match(/draft=([^&]+)/);
        const raw = m ? decodeURIComponent(escape(atob(decodeURIComponent(m[1])))) : localStorage.getItem("exodiuspay-launch-draft");
        if (raw) {
          const d = JSON.parse(raw);
          if (d.f) setF((p) => ({ ...p, ...d.f }));
          if (d.provider === "google" || d.provider === "email") setProvider(d.provider);
          if (typeof d.devBuy === "string") setDevBuy(d.devBuy);
          if (d.img) { const b = await fetch(d.img).then((r) => r.blob()); setImage(new File([b], d.imgName || "image." + (b.type.split("/")[1] || "png"), { type: b.type })); }
        }
        if (m) history.replaceState(null, "", location.pathname + location.search);
      } catch {}
      setRestored(true);
    })();
  }, []);
  useEffect(() => {
    if (!restored) return;
    try { localStorage.setItem("exodiuspay-launch-draft", JSON.stringify({ f, provider, devBuy })); } catch {}
    const w = window as unknown as { __exodiuspayHandoff?: () => Promise<string> };
    w.__exodiuspayHandoff = async () => {
      let img = "";
      if (image) {
        const fd = new FormData(); fd.append("image", image);
        const r = await fetch("/api/draft/", { method: "POST", body: fd });
        if (r.ok) img = (await r.json()).url;
      }
      const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ f, provider, devBuy, img, imgName: image?.name }))));
      return `${location.origin}${location.pathname}#draft=${encodeURIComponent(payload)}`;
    };
    return () => { delete w.__exodiuspayHandoff; };
  }, [restored, f, provider, devBuy, image]);

  const ok = publicKey && f.name && f.symbol && /\S+@\S+\.\S+/.test(f.email) && image;

  const go = async () => {
    setErr(""); setStep("preparing");
    try {
      const fd = new FormData();
      Object.entries({ name: f.name, symbol: f.symbol, description: f.description, recipientEmail: f.email, provider, twitter: f.twitter, launchedBy: publicKey!.toBase58() }).forEach(([k, v]) => fd.append(k, v));
      fd.append("image", image!);
      const r = await fetch("/api/launch/", { method: "POST", body: fd }); const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setRes(j); setStep("fund");
      // the launcher funds the new creator wallet: pump.fun's launch cost plus an optional first buy
      const extra = Math.max(0, Number(devBuy) || 0);
      const lamports = j.fundLamports + Math.round(extra * LAMPORTS_PER_SOL) + (extra > 0 ? 0.002 * LAMPORTS_PER_SOL : 0);
      const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: publicKey!, toPubkey: new PublicKey(j.creator), lamports: Math.round(lamports) }));
      const sig = await sendTransaction(tx, connection);
      await connection.confirmTransaction(sig, "confirmed");
      setStep("launching");
      for (let i = 0; i < 6; i++) {
        const lr = await fetch(`/api/launch/${j.id}/`, { method: "POST" }); const lj = await lr.json();
        if (lr.ok) { setRes({ ...j, sig: lj.sig }); setStep("live"); try { localStorage.removeItem("exodiuspay-launch-draft"); } catch {} return; }
        if (lr.status !== 402) throw new Error(lj.error);
        await new Promise((s) => setTimeout(s, 2500));
      }
      throw new Error("Funding didn't arrive in time. Your launch is saved; try again in a minute.");
    } catch (e) { setErr((e as Error).message || "Launch failed."); setStep("error"); }
  };

  if (step === "live" && res) return (
    <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4, ease }} className="text-center">
      <p className="t-label">Live on pump.fun</p>
      <h2 className="t-h2 mt-4">${f.symbol} is out.</h2>
      <p className="t-lead mt-3">Every creator fee it earns is booked to {f.email.replace(/^(.).*(@.*)$/, "$1•••$2")}, claimable with {provider === "google" ? "Google" : "an email link"}.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a className="btn btn-primary" href={`https://pump.fun/coin/${res.mint}`} target="_blank" rel="noreferrer">Open on pump.fun</a>
        <a className="btn btn-quiet" href={`https://axiom.trade/t/${res.mint}`} target="_blank" rel="noreferrer">Trade on Axiom</a>
      </div>
      <p className="mt-6 font-mono text-[12px] text-ash break-all">{res.mint}</p>
    </motion.div>
  );

  const busy = step === "preparing" || step === "fund" || step === "launching";
  const label = "block text-[13px] font-medium text-porcelain/90 mb-2";
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <div className="rounded-[22px] border border-line bg-ink-2 p-4 sm:p-5 space-y-5">
        {/* image */}
        <div>
          <div className="flex items-baseline justify-between"><span className={label}>Image</span><span className="text-[11px] text-ash">PNG, JPG, GIF or WebP</span></div>
          <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f0 = e.dataTransfer.files?.[0]; if (f0) setImage(f0); }}
            className="flex cursor-pointer items-center gap-4 rounded-[16px] border border-dashed border-[#34343a] bg-ink p-3 transition-colors [@media(hover:hover)]:hover:border-[#4a4a52]">
            <span className="grid size-[72px] shrink-0 place-items-center overflow-hidden rounded-[12px] bg-raised">
              {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <ImageIcon />}
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-medium truncate">{image ? image.name : "Add an image"}</span>
              <span className="block text-[13px] text-ash">{image ? "Tap to change" : "Click or drop it here. Square works best."}</span>
            </span>
            <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="sr-only" onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className={label}>Name</span>
            <input className="field" placeholder="Moon Cat" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value.slice(0, 32) })} /></label>
          <label><span className={label}>Ticker</span>
            <span className="relative block"><span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ash">$</span>
            <input className="field !pl-8 uppercase" placeholder="MOONCAT" value={f.symbol} onChange={(e) => setF({ ...f, symbol: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10) })} /></span></label>
        </div>

        <label className="block"><span className="flex items-baseline justify-between"><span className={label}>Description</span><span className="text-[11px] text-ash">optional</span></span>
          <textarea className="field !h-24 py-3 resize-y" placeholder="What is this coin about?" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value.slice(0, 500) })} /></label>

        {/* recipient */}
        <div className="rounded-[18px] border border-line bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[15px] font-medium">Creator fees go to</p>
            <span className="rounded-md bg-porcelain px-2 py-0.5 text-[11px] font-semibold text-ink">{provider === "google" ? "Gmail" : "Email"}</span>
          </div>
          <Seg value={provider} onChange={setProvider} />
          <label className="block"><span className={label}>{provider === "google" ? "Gmail address" : "Email address"}</span>
            <input className="field" type="email" placeholder={provider === "google" ? "name@gmail.com" : "name@icloud.com"} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value.trim() })} autoCapitalize="none" autoCorrect="off" autoComplete="off" /></label>
          <p className="flex gap-2 rounded-[12px] bg-ink px-3 py-2.5 text-[12.5px] leading-relaxed text-ash">
            <span aria-hidden="true" className="mt-[3px] size-3.5 shrink-0 rounded-full border border-ash" />
            100% of this coin&apos;s creator fees are booked to this address. They claim in SOL by {provider === "google" ? "signing in with Google" : "opening a link we email them"}, no wallet needed. Unclaimed fees stay claimable. Only a mask like n•••@gmail.com is public.
          </p>
        </div>

        {/* extras */}
        <details className="group rounded-[16px] border border-dashed border-[#34343a] px-4 py-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-[14px] text-mist"><span className="text-[18px] leading-none transition-transform group-open:rotate-45">+</span>Add socials and a first buy</summary>
          <div className="mt-3 space-y-3">
            <input className="field" placeholder="X link (optional)" value={f.twitter} onChange={(e) => setF({ ...f, twitter: e.target.value })} aria-label="X link" />
            <label className="flex items-center justify-between gap-3 text-[14px]">
              <span className="text-mist">First buy (held by Exodiuspay)</span>
              <span className="flex items-center gap-2"><input inputMode="decimal" className="field !w-24 num text-right" value={devBuy} onChange={(e) => setDevBuy(e.target.value.replace(/[^0-9.]/g, ""))} aria-label="First buy in SOL" /><span className="text-mist">SOL</span></span>
            </label>
          </div>
        </details>

        <div className="flex items-center justify-between border-t border-line pt-4 text-[14px]">
          <span className="text-mist">Launch fee</span><span className="num">≈0.035 SOL{Number(devBuy) > 0 ? ` + ${devBuy} SOL` : ""}</span>
        </div>

        <div aria-live="polite">
          {err && <p className="mb-3 text-[13px] text-[#d6a98a]">{err}</p>}
          <AnimatePresence mode="wait" initial={false}>
            {busy && (
              <motion.p key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mb-3 text-[14px] text-mist">
                {step === "preparing" ? "Uploading metadata, creating the creator wallet…" : step === "fund" ? "Approve the launch payment in your wallet…" : "Launching on pump.fun…"}
              </motion.p>
            )}
          </AnimatePresence>
          {!publicKey ? <div className="[&>*]:w-full [&_button]:w-full [&_button]:!h-[52px]"><ConnectButton /></div>
            : <button type="button" onClick={go} disabled={!ok || busy} className="btn btn-primary w-full !h-[52px]">{busy ? "Launching…" : "Launch coin"}</button>}
        </div>
      </div>

      {/* preview */}
      <aside className="space-y-4 lg:sticky lg:top-24">
        <p className="text-[13px] text-ash">Preview</p>
        <div className="rounded-[20px] border border-line bg-ink-2 p-2">
          <div className="relative aspect-square overflow-hidden rounded-[14px] bg-raised">
            {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center"><ImageIcon /></div>}
            <span className="absolute right-2.5 top-2.5 rounded-full bg-ink/80 px-2 py-0.5 text-[10px] text-mist">now</span>
            <span className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-ink/80 py-1 pl-1 pr-2.5 text-[12px] backdrop-blur">
              <span className="rounded-full bg-porcelain px-1.5 text-[10px] font-semibold text-ink">{provider === "google" ? "Gmail" : "Email"}</span>
              {f.email ? f.email.replace(/^(.).*(@.*)$/, "$1•••$2") : "recipient"}
            </span>
          </div>
          <div className="px-2 pb-2 pt-3">
            <p className="flex items-baseline gap-2 text-[15px] font-medium"><span className="truncate">{f.name || "Coin name"}</span><span className="font-mono text-[11px] text-ash">{f.symbol || "TICKER"}</span></p>
            <p className="mt-0.5 text-[14px] font-medium">New <span className="font-mono text-[11px] font-normal text-ash">on pump.fun</span></p>
          </div>
        </div>
        <div className="rounded-[20px] border border-line bg-ink-2 p-5">
          <h3 className="text-[17px] font-medium">How it routes</h3>
          {[["You pay", "≈0.035 SOL"], ["Exodiuspay's coin wallet creates it", "on pump.fun"], ["Creator fees", provider === "google" ? "100% → Gmail" : "100% → Email"], ["Every record", "ML-DSA signed"]].map(([a, b]) => (
            <div key={a} className="flex justify-between gap-3 border-t border-line py-3 text-[14px] first-of-type:mt-3"><span className="text-mist">{a}</span><span className="text-right">{b}</span></div>
          ))}
        </div>
      </aside>
    </div>
  );
}

function ImageIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-ash" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="9" cy="9" r="2" /><path d="m21 15-4.5-4.5L5 21" /></svg>;
}

export function Launch() { return <Wallets><LaunchInner /></Wallets>; }
