"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletReadyState } from "@solana/wallet-adapter-base";
import { PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Symbol } from "@/components/brand/Brand";
import { signer, fingerprint, type Instruction } from "@/lib/pq";
import { buildSend, buildCollect, buildSplit, simulate, lookupCoin, toPubkey, short, solscan, sol, pushActivity, type CoinInfo } from "@/lib/solana";

// The Exodiuspay application: Send and Creator Fees in one surface. Switching
// modes transforms the same layout — the amount becomes the fee balance,
// the single recipient becomes several. Every transaction is simulated
// before the wallet is asked to sign, and only confirmed transactions
// produce a receipt.

const ease = [0.23, 1, 0.32, 1] as const;
type Mode = "send" | "fees";
type RType = "wallet" | "x" | "email" | "link";

/* ─────────────── wallet ─────────────── */

export function ConnectButton() {
  const { wallets, select, connect, publicKey, disconnect, connecting, wallet } = useWallet();
  const [open, setOpen] = useState(false);
  const ready = wallets.filter((w) => w.readyState === WalletReadyState.Installed || w.readyState === WalletReadyState.Loadable);
  useEffect(() => { if (wallet && !publicKey && !connecting) connect().catch(() => {}); }, [wallet, publicKey, connecting, connect]);
  if (publicKey) return <button type="button" onClick={() => disconnect()} className="btn btn-sm btn-quiet num" title="Disconnect">{short(publicKey.toBase58())}</button>;
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(!open)} className="btn btn-sm btn-quiet" aria-expanded={open}>{connecting ? "Connecting…" : "Connect wallet"}</button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.18, ease }}
            className="plate absolute right-0 top-11 z-50 w-[260px] p-2 origin-top-right">
            {ready.length ? ready.map((w) => (
              <button key={w.adapter.name} type="button" onClick={() => { select(w.adapter.name); setOpen(false); }}
                className="flex w-full min-h-12 items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[15px] hover:bg-raised active:bg-raised transition-colors">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={w.adapter.icon} alt="" width={22} height={22} className="rounded-[6px]" />{w.adapter.name}
              </button>
            )) : <NoWallet />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// On a phone, wallets live in their own apps: open this page inside the wallet's browser instead.
function NoWallet() {
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(window.matchMedia("(pointer: coarse)").matches), []);
  if (touch) {
    const ref = encodeURIComponent(location.origin);
    return (
      <div className="p-1">
        <p className="px-2 pb-2 pt-1 text-[13px] text-mist">Open Exodiuspay in your wallet app:</p>
        {[["Phantom", (u: string) => `https://phantom.app/ul/browse/${encodeURIComponent(u)}?ref=${ref}`], ["Solflare", (u: string) => `https://solflare.com/ul/v1/browse/${encodeURIComponent(u)}?ref=${ref}`]].map(([n, mk]) => (
          <a key={n as string} href={(mk as (u: string) => string)(location.href)}
            onClick={async (e) => {
              // carry whatever the page was filling in (e.g. a launch draft) into the wallet's browser
              const handoff = (window as unknown as { __exodiuspayHandoff?: () => Promise<string> }).__exodiuspayHandoff;
              if (!handoff) return;
              e.preventDefault();
              let target = location.href;
              try { target = await handoff(); } catch {}
              location.href = (mk as (u: string) => string)(target);
            }}
            className="flex h-12 items-center justify-between rounded-[10px] px-3 text-[15px] active:bg-raised">{n as string}<span className="text-ash">↗</span></a>
        ))}
      </div>
    );
  }
  return <p className="px-3 py-3 text-[13px] leading-relaxed text-mist">No Solana wallet found in this browser. Install <a className="underline" href="https://phantom.com" target="_blank" rel="noreferrer">Phantom</a>, <a className="underline" href="https://solflare.com" target="_blank" rel="noreferrer">Solflare</a> or <a className="underline" href="https://backpack.app" target="_blank" rel="noreferrer">Backpack</a>, then reload.</p>;
}

/* ─────────────── shared bits ─────────────── */

function Seg<T extends string>({ id, value, options, onChange }: { id: string; value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="group" aria-label={id}>
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)}>
          {value === o.v && <motion.span layoutId={`app-${id}`} className="seg-thumb" transition={{ type: "spring", duration: 0.32, bounce: 0.12 }} />}
          {o.l}
        </button>
      ))}
    </div>
  );
}
const Row = ({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) => (
  <div className="flex items-start justify-between gap-6 py-2.5 text-[14px]"><span className="text-ash shrink-0">{k}</span><span className={`text-right text-porcelain break-all ${mono ? "font-mono text-[12.5px]" : ""}`}>{v}</span></div>
);
const Note = ({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "warn" | "ok" }) => (
  <p className={`text-[13px] leading-relaxed ${tone === "warn" ? "text-[#d6a98a]" : tone === "ok" ? "text-ok" : "text-ash"}`}>{children}</p>
);

/* ─────────────── send ─────────────── */

type SendStep = "form" | "review" | "signing" | "confirming" | "done" | "error";

function Send() {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const [asset, setAsset] = useState<"SOL" | "USDC">("USDC");
  const [amount, setAmount] = useState("");
  const [rtype, setRtype] = useState<RType>("wallet");
  const [to, setTo] = useState("");
  const [step, setStep] = useState<SendStep>("form");
  const [err, setErr] = useState("");
  const [fee, setFee] = useState<number | null>(null);
  const [sig, setSig] = useState("");
  const [att, setAtt] = useState<{ fp: string; bytes: number; ok: boolean } | null>(null);
  const dest = rtype === "wallet" ? toPubkey(to) : null;
  const canReview = !!publicKey && !!dest && /^\d*\.?\d+$/.test(amount) && Number(amount) > 0;

  const review = async () => {
    setErr("");
    try {
      const { fee } = await buildSend(connection, publicKey!, dest!, asset, amount);
      setFee(fee);
      // app-level post-quantum attestation of the exact instruction (Solana itself still uses Ed25519)
      const s = await signer();
      const ins: Instruction = { v: 1, amount, asset, to: dest!.toBase58(), nonce: Date.now().toString(36) };
      const sg = s.sign(ins);
      setAtt({ fp: await fingerprint(s.publicKey), bytes: sg.length, ok: s.verify(sg, ins) });
      setStep("review");
    } catch (e) { setErr((e as Error).message || "Could not prepare the payment."); }
  };

  const authorize = async () => {
    setErr(""); setStep("signing");
    try {
      const { tx, lastValidBlockHeight } = await buildSend(connection, publicKey!, dest!, asset, amount);
      await simulate(connection, tx);
      const s = await sendTransaction(tx, connection);
      setSig(s); setStep("confirming");
      const r = await connection.confirmTransaction({ signature: s, blockhash: tx.recentBlockhash!, lastValidBlockHeight }, "confirmed");
      if (r.value.err) throw new Error("The network rejected the transaction.");
      pushActivity({ kind: "send", sig: s, at: Date.now(), summary: `${amount} ${asset} → ${short(dest!.toBase58())}` });
      setStep("done");
    } catch (e) { setErr((e as Error).message?.slice(0, 200) || "Payment failed."); setStep("error"); }
  };

  if (step === "done") return (
    <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4, ease }} className="text-center py-6">
      <Symbol size={46} className="mx-auto text-silver" />
      <p className="t-label mt-6">Receipt · confirmed on Solana</p>
      <p className="mt-3 num text-[52px] font-semibold tracking-[-0.05em] leading-none">{amount}<span className="ml-2 text-[18px] text-mist">{asset}</span></p>
      <p className="mt-2 text-mist">to {short(dest!.toBase58(), 6)}</p>
      <div className="plate mt-8 px-5 py-2 text-left">
        <Row k="Transaction" v={<a className="underline" href={solscan(sig)} target="_blank" rel="noreferrer">{short(sig, 8)}</a>} mono />
        <Row k="Network fee" v={fee != null ? `${sol(fee)} SOL` : "—"} />
        <Row k="Instruction" v={att ? `ML-DSA-65 · ${att.fp}` : "—"} mono />
      </div>
      <button type="button" onClick={() => { setStep("form"); setAmount(""); setTo(""); setSig(""); }} className="btn btn-quiet mt-6">New payment</button>
    </motion.div>
  );

  return (
    <div>
      <div className="flex items-center justify-between">
        <Seg id="asset" value={asset} options={[{ v: "USDC", l: "USDC" }, { v: "SOL", l: "SOL" }]} onChange={setAsset} />
        <span className="t-label">No price feed · amounts in {asset}</span>
      </div>
      <motion.label layoutId="amount" className="mt-6 block text-center">
        <span className="sr-only">Amount</span>
        <input inputMode="decimal" placeholder="0" value={amount} disabled={step !== "form" && step !== "error"}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 12))}
          className="num w-full bg-transparent text-center text-[64px] md:text-[76px] font-semibold tracking-[-0.06em] leading-none outline-none placeholder:text-[#2e2e33]" />
        <span className="mt-1 block text-[15px] text-mist">{asset}</span>
      </motion.label>

      <motion.div layoutId="recipients" className="plate mt-8 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="t-label">To</span>
          <Seg id="rtype" value={rtype} options={[{ v: "wallet", l: "Wallet" }, { v: "email", l: "Email · soon" }, { v: "x", l: "X · soon" }]} onChange={(v) => { setRtype(v); setTo(""); }} />
        </div>
        <input value={to} onChange={(e) => setTo(e.target.value)} disabled={rtype === "link"} aria-label="Recipient"
          autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" placeholder={rtype === "wallet" ? "Solana address" : rtype === "x" ? "@handle" : rtype === "email" ? "name@domain.com" : "Anyone with the link"} className="field mt-3 font-mono text-[14px]" />
        {rtype === "wallet" && to && !dest && <div className="mt-2"><Note tone="warn">That is not a valid Solana address.</Note></div>}
        {rtype !== "wallet" && (
          <div className="mt-3"><Note>Sending to {rtype === "x" ? "an X account" : rtype === "email" ? "an email address" : "a claim link"} is coming next: the recipient will claim it the same way creator fees are claimed. For now, send to a Solana wallet.</Note></div>
        )}
      </motion.div>

      <AnimatePresence initial={false}>
        {(step === "review" || step === "signing" || step === "confirming") && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease }} className="overflow-hidden">
            <div className="plate mt-4 px-5 py-2">
              <Row k="You send" v={`${amount} ${asset}`} />
              <Row k="To" v={dest ? short(dest.toBase58(), 6) : "—"} mono />
              <Row k="Network fee (est.)" v={fee != null ? `${sol(fee)} SOL` : "—"} />
              {asset === "USDC" && <Row k="Token account" v="Created for the recipient if missing" />}
              <Row k="Instruction" v={att ? `ML-DSA-65 ${att.ok ? "valid" : "invalid"} · ${att.bytes.toLocaleString("en-US")} B` : "—"} />
              <Row k="Key" v={att?.fp ?? "—"} mono />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-6" aria-live="polite">
        {err && <div className="mb-3"><Note tone="warn">{err}</Note></div>}
        {!publicKey ? <div className="flex justify-center"><ConnectButton /></div>
          : step === "form" || step === "error" ? <button type="button" disabled={!canReview} onClick={review} className="btn btn-primary w-full !h-[52px]">Review payment</button>
          : step === "review" ? (
            <div className="grid grid-cols-[auto_1fr] gap-3">
              <button type="button" onClick={() => setStep("form")} className="btn btn-quiet !h-[52px]">Edit</button>
              <button type="button" onClick={authorize} className="btn btn-primary !h-[52px]">Authorize in wallet</button>
            </div>
          ) : <button type="button" disabled className="btn btn-primary w-full !h-[52px]">{step === "signing" ? "Waiting for your wallet…" : "Confirming on Solana…"}</button>}
        {sig && step === "confirming" && <p className="mt-3 text-center text-[13px] text-ash">Sent · <a href={solscan(sig)} target="_blank" rel="noreferrer" className="underline">{short(sig, 6)}</a></p>}
      </div>
    </div>
  );
}

/* ─────────────── creator fees ─────────────── */

type Rec = { to: string; pct: number };

function Fees() {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const [mint, setMint] = useState("");
  const [coin, setCoin] = useState<CoinInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<"" | "collect" | "split">("");
  const [total, setTotal] = useState("");
  const [recs, setRecs] = useState<Rec[]>([{ to: "", pct: 50 }, { to: "", pct: 30 }, { to: "", pct: 20 }]);
  const sum = recs.reduce((a, r) => a + r.pct, 0);
  const valid = recs.every((r) => toPubkey(r.to)) && sum === 100;
  const isCreator = !!publicKey && coin?.creator === publicKey.toBase58();

  const look = async () => {
    setErr(""); setMsg(""); setCoin(null); setLoading(true);
    try { const c = await lookupCoin(connection, mint); setCoin(c); if (c.claimable) setTotal((c.claimable / LAMPORTS_PER_SOL).toFixed(6).replace(/0+$/, "").replace(/\.$/, "")); }
    catch (e) { setErr((e as Error).message?.includes("Invalid public key") ? "That is not a valid token address." : (e as Error).message || "Lookup failed."); }
    finally { setLoading(false); }
  };

  const collect = async () => {
    setErr(""); setMsg(""); setBusy("collect");
    try {
      const tx = await buildCollect(connection, publicKey!);
      try { await simulate(connection, tx); } catch { throw new Error("Collecting this coin's fees from Exodiuspay isn't supported yet. Collect them on pump.fun, then distribute here."); }
      const s = await sendTransaction(tx, connection);
      await connection.confirmTransaction(s, "confirmed");
      pushActivity({ kind: "collect", sig: s, at: Date.now(), summary: `Collected creator fees · ${coin?.symbol || short(mint)}` });
      setMsg(`Collected · ${short(s, 6)}`); await look();
    } catch (e) { setErr((e as Error).message?.slice(0, 220) || "Collect failed."); } finally { setBusy(""); }
  };

  const split = async () => {
    setErr(""); setMsg(""); setBusy("split");
    try {
      const tx = await buildSplit(connection, publicKey!, total, recs.map((r) => ({ to: new PublicKey(r.to.trim()), pct: r.pct })));
      await simulate(connection, tx);
      const s = await sendTransaction(tx, connection);
      await connection.confirmTransaction(s, "confirmed");
      pushActivity({ kind: "split", sig: s, at: Date.now(), summary: `${total} SOL split ${recs.map((r) => r.pct + "%").join(" / ")}` });
      setMsg(`Distributed · ${short(s, 6)}`);
    } catch (e) { setErr((e as Error).message?.slice(0, 220) || "Distribution failed."); } finally { setBusy(""); }
  };

  return (
    <div>
      <motion.div layoutId="amount" className="text-center">
        <p className="t-label">Creator fees</p>
        <p className="mt-3 num text-[56px] md:text-[64px] font-semibold tracking-[-0.06em] leading-none">{coin?.claimable != null ? sol(coin.claimable) : "—"}<span className="ml-2 text-[18px] text-mist">SOL</span></p>
        <p className="mt-2 text-[14px] text-mist">{coin ? `${coin.name}${coin.symbol ? ` · $${coin.symbol}` : ""}` : "Paste a pump.fun token to inspect its creator vault"}</p>
      </motion.div>

      <div className="mt-8 flex gap-2">
        <input value={mint} onChange={(e) => setMint(e.target.value.trim())} placeholder="Token mint address" aria-label="Token mint address" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="search" className="field font-mono text-[13px]" />
        <button type="button" onClick={look} disabled={!mint || loading} className="btn btn-quiet shrink-0 !h-12">{loading ? "…" : "Inspect"}</button>
      </div>

      {coin && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }} className="plate mt-4 px-5 py-2">
          <div className="flex items-center gap-3 py-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {coin.image ? <img src={coin.image} alt="" width={36} height={36} className="h-9 w-9 rounded-[10px] object-cover" /> : <span className="h-9 w-9 rounded-[10px] bg-raised" />}
            <div><p className="text-[15px]">{coin.name}</p><p className="font-mono text-[12px] text-ash">{short(coin.mint, 6)}</p></div>
          </div>
          <Row k="Creator authority" v={coin.creator ? short(coin.creator, 6) : "Not a pump.fun bonding-curve coin"} mono />
          <Row k="Your wallet" v={!publicKey ? "Not connected" : isCreator ? "Is the creator" : "Not the creator"} />
          <Row k="Curve" v={coin.complete == null ? "—" : coin.complete ? "Migrated" : "Bonding"} />
          <Row k="Vault balance" v={coin.vaultLamports != null ? `${sol(coin.vaultLamports)} SOL` : "—"} />
          <Row k="Fee sharing" v="Not detected" />
          <div className="pt-2 pb-3">
            {coin.complete && <Note>After migration, fees accrue in PumpSwap&apos;s creator vault, which Exodiuspay does not read yet.</Note>}
            {publicKey && isCreator && (coin.claimable ?? 0) > 0 && <button type="button" onClick={collect} disabled={!!busy} className="btn btn-quiet w-full mt-2">{busy === "collect" ? "Collecting…" : "Collect to my wallet"}</button>}
          </div>
        </motion.div>
      )}

      <motion.div layoutId="recipients" className="plate mt-4 p-4">
        <div className="flex items-center justify-between"><span className="t-label">Distribute</span><span className={`num text-[13px] ${sum === 100 ? "text-mist" : "text-[#d6a98a]"}`}>{sum}%</span></div>
        <label className="mt-3 flex items-center gap-2"><span className="sr-only">Amount to distribute</span>
          <input inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="Amount" className="field num" />
          <span className="text-mist">SOL</span>
        </label>
        <LayoutGroup>
          {recs.map((r, i) => (
            <motion.div layout key={i} className="mt-3 grid grid-cols-[1fr_76px_auto] items-center gap-2">
              <input value={r.to} onChange={(e) => setRecs(recs.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)))} placeholder="Recipient wallet" aria-label={`Recipient ${i + 1}`} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="field font-mono text-[12.5px]" />
              <label className="relative"><span className="sr-only">Share {i + 1}</span>
                <input inputMode="numeric" value={r.pct} onChange={(e) => setRecs(recs.map((x, j) => (j === i ? { ...x, pct: Math.min(100, Number(e.target.value.replace(/\D/g, "")) || 0) } : x)))} className="field num pr-7 text-right" />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-ash text-[13px]">%</span>
              </label>
              <button type="button" onClick={() => setRecs(recs.filter((_, j) => j !== i))} disabled={recs.length <= 1} className="h-12 w-10 text-ash hover:text-porcelain disabled:opacity-30" aria-label={`Remove recipient ${i + 1}`}>×</button>
            </motion.div>
          ))}
        </LayoutGroup>
        <div className="mt-3 flex items-center justify-between">
          <button type="button" onClick={() => setRecs([...recs, { to: "", pct: 0 }])} disabled={recs.length >= 8} className="text-[13px] text-mist hover:text-porcelain">+ Add recipient</button>
          <span className="text-[12px] text-ash">Wallets now · verified X identities with the claim service</span>
        </div>
      </motion.div>

      <div className="mt-6" aria-live="polite">
        {err && <div className="mb-3"><Note tone="warn">{err}</Note></div>}
        {msg && <div className="mb-3"><Note tone="ok">{msg}</Note></div>}
        {!publicKey ? <div className="flex justify-center"><ConnectButton /></div>
          : <button type="button" onClick={split} disabled={!valid || !total || !!busy} className="btn btn-primary w-full !h-[52px]">{busy === "split" ? "Waiting for your wallet…" : "Distribute from my wallet"}</button>}
        <p className="mt-3 text-center text-[12px] text-ash">Sent from your connected wallet in one transaction, simulated first. Launch coins on <a className="underline" href="https://pump.fun" target="_blank" rel="noreferrer">pump.fun</a>; trade on pump.fun or Axiom.</p>
      </div>
    </div>
  );
}

/* ─────────────── shell ─────────────── */

export function QApp() {
  const [mode, setMode] = useState<Mode>("send");
  useEffect(() => { if (new URLSearchParams(location.search).get("mode") === "fees") setMode("fees"); }, []);
  const title = useMemo(() => (mode === "send" ? "Send to anyone." : "Collect your own creator fees."), [mode]);
  return (
    <div className="min-h-svh pt-24 pb-28 md:pb-16">
      <div className="frame">
        <div className="mx-auto max-w-[520px]">
          <div className="flex items-center justify-between gap-4">
            <p className="t-label">{mode === "send" ? "Send crypto" : "Creator fees"}</p>
            <ConnectButton />
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.h1 key={title} initial={{ opacity: 0, y: 6, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -6, filter: "blur(4px)" }} transition={{ duration: 0.28, ease }}
              className="mt-10 text-[30px] md:text-[36px] font-semibold tracking-[-0.045em]">{title}</motion.h1>
          </AnimatePresence>
          <div className="mt-8">
            <LayoutGroup>{mode === "send" ? <Send /> : <Fees />}</LayoutGroup>
          </div>
          <p className="mt-8 text-center text-[13px] text-ash">
            {mode === "send"
              ? <>Launched a coin from your own wallet? <button type="button" className="underline underline-offset-4 hover:text-mist" onClick={() => { setMode("fees"); history.replaceState(null, "", "?mode=fees"); }}>Collect its creator fees</button></>
              : <><button type="button" className="underline underline-offset-4 hover:text-mist" onClick={() => { setMode("send"); history.replaceState(null, "", location.pathname); }}>Back to sending</button> · Want fees to go to an email? <Link href="/launch/" className="underline underline-offset-4 hover:text-mist">Launch with Exodiuspay</Link></>}
          </p>
        </div>
      </div>
    </div>
  );
}
