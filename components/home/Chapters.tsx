"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useQ, DEFAULT_RECIPIENT, type Chapter, type RecipientType } from "@/lib/store";
import { signer, fingerprint, type Instruction } from "@/lib/pq";

const Scene = dynamic(() => import("@/components/scene/Scene"), { ssr: false });

// The homepage is one continuous product film: a sticky studio scene and
// chapters that scroll past it. Each chapter sets the scene's state and
// offers a real control, so the animation always explains the product.

function useEnv() {
  const [env, setEnv] = useState({ portrait: false, reduce: false, gl: true, ready: false });
  useEffect(() => {
    const mq = window.matchMedia("(max-aspect-ratio: 4/5)");
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let gl = true;
    // a GPU is required: software rendering (SwiftShader, llvmpipe) keeps the still; ?gl=force overrides
    try {
      const c = document.createElement("canvas");
      const ctx = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
      const info = ctx?.getExtension("WEBGL_debug_renderer_info");
      const name = ctx && info ? String(ctx.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
      gl = !!ctx && (!/swiftshader|llvmpipe|software|basic render/i.test(name) || new URLSearchParams(location.search).get("gl") === "force");
      ctx?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch { gl = false; }
    const upd = () => setEnv({ portrait: mq.matches, reduce: rm.matches, gl, ready: true });
    upd(); mq.addEventListener("change", upd); rm.addEventListener("change", upd);
    return () => { mq.removeEventListener("change", upd); rm.removeEventListener("change", upd); };
  }, []);
  return env;
}

function Section({ id, chapter, children, className = "", wide = false }: { id?: string; chapter: Chapter; children: React.ReactNode; className?: string; wide?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const set = useQ((s) => s.set);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) set({ chapter }); }, { rootMargin: "-48% 0px -48% 0px" });
    io.observe(el); return () => io.disconnect();
  }, [chapter, set]);
  return (
    <section ref={ref} id={id} data-chapter={chapter} className={`relative min-h-svh flex items-end md:items-center pb-24 md:pb-0 ${className}`}>
      <div className="frame w-full relative z-30">
        <div className={`${wide ? "max-w-[640px]" : "max-w-[460px]"} `}>{children}</div>
      </div>
    </section>
  );
}

const Kicker = ({ n, t }: { n: string; t: string }) => <p className="t-label flex items-center gap-3"><span className="text-silver">{n}</span><span className="h-px w-6 bg-line" />{t}</p>;

/* ─────────── chapter 1 · send ─────────── */
const TYPES: { id: RecipientType; label: string; ph: string }[] = [
  { id: "x", label: "X", ph: "@handle" },
  { id: "email", label: "Email", ph: "name@domain.com" },
  { id: "wallet", label: "Wallet", ph: "Solana address" },
  { id: "link", label: "Link", ph: "Anyone with the link" },
];

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {value === o.id && <motion.span layoutId={`seg-${label}`} className="seg-thumb" transition={{ type: "spring", duration: 0.35, bounce: 0.15 }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function SendDemo() {
  const { amount, asset, rtype, recipient, set } = useQ();
  const t = TYPES.find((x) => x.id === rtype)!;
  return (
    <div className="mt-7 space-y-4">
      <label className="block">
        <span className="t-label">Amount</span>
        <span className="mt-2 flex items-center gap-3">
          <input inputMode="decimal" value={amount} aria-label="Amount"
            onChange={(e) => set({ amount: e.target.value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 9) })}
            className="field num !h-14 !text-[28px] font-semibold tracking-[-0.04em]" />
          <Seg label="Asset" value={asset} options={[{ id: "SOL", label: "SOL" }, { id: "USDC", label: "USDC" }]} onChange={(a) => set({ asset: a })} />
        </span>
      </label>
      <div>
        <span className="t-label">Recipient</span>
        <div className="mt-2"><Seg label="Recipient type" value={rtype} options={TYPES} onChange={(r) => set({ rtype: r, recipient: DEFAULT_RECIPIENT[r] })} /></div>
        <input value={rtype === "link" ? "" : recipient} placeholder={t.ph} disabled={rtype === "link"} aria-label="Recipient"
          onChange={(e) => set({ recipient: e.target.value.slice(0, 44) })} className="field mt-2" />
      </div>
      <p className="text-[13px] text-ash">Demo: nothing is sent. {rtype === "wallet" ? "Wallet payments settle directly on Solana in the app." : "Identity payments become a secure claim the recipient opens."}</p>
    </div>
  );
}

/* ─────────── chapter 2 · fees ─────────── */
function FeesDemo() {
  const { routes, setPct } = useQ();
  return (
    <div className="mt-7 space-y-4">
      {routes.map((r, i) => (
        <div key={r.label}>
          <div className="flex items-baseline justify-between"><span className="text-[15px]">{r.label}</span><span className="num text-[15px] text-silver">{r.pct}%</span></div>
          <input type="range" className="rail" min={5} max={90} value={r.pct} aria-label={`${r.label} share`} style={{ ["--p" as string]: `${((r.pct - 5) / 85) * 100}%` }}
            onChange={(e) => setPct(i, Number(e.target.value))} />
        </div>
      ))}
      <p className="text-[13px] text-ash">Each share sets the thickness of its route. Splits always total 100%.</p>
    </div>
  );
}

/* ─────────── chapter 3 · verification (real ML-DSA-65) ─────────── */
function VerifyDemo() {
  const { set, chapter } = useQ();
  const [s, setS] = useState<Awaited<ReturnType<typeof signer>> | null>(null);
  const [signed, setSigned] = useState<Instruction | null>(null);
  const [sig, setSig] = useState<Uint8Array | null>(null);
  const [draft, setDraft] = useState<Instruction | null>(null);
  const [fp, setFp] = useState("");
  const [ok, setOk] = useState(true);

  useEffect(() => {
    if (chapter !== "verify" || s) return;
    (async () => {
      const k = await signer();
      const ins: Instruction = { v: 1, amount: "250", asset: "USDC", to: "@mara", nonce: Array.from(crypto.getRandomValues(new Uint8Array(6))).map((b) => b.toString(16).padStart(2, "0")).join("") };
      setS(k); setSigned(ins); setDraft(ins); setSig(k.sign(ins)); setFp(await fingerprint(k.publicKey));
    })();
  }, [chapter, s]);

  useEffect(() => {
    if (!s || !sig || !draft) return;
    const valid = s.verify(sig, draft);
    setOk(valid);
    set({ verified: valid, amount: draft.amount, asset: draft.asset as "SOL" | "USDC", recipient: draft.to });
  }, [draft, s, sig, set]);

  if (!draft || !signed) return <p className="mt-7 text-[14px] text-ash">Generating an ML-DSA-65 key in your browser…</p>;
  return (
    <div className="mt-7">
      <div className="plate p-4">
        <p className="t-label">Signed instruction · edit it</p>
        <div className="mt-3 grid grid-cols-[88px_1fr] items-center gap-y-2 font-mono text-[13px]">
          <span className="text-ash">amount</span>
          <input value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value.slice(0, 10) })} className="field !h-10 font-mono" aria-label="Signed amount" />
          <span className="text-ash">to</span>
          <input value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value.slice(0, 30) })} className="field !h-10 font-mono" aria-label="Signed recipient" />
          <span className="text-ash">nonce</span><span className="text-mist">{draft.nonce}</span>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-4" aria-live="polite">
        <p className={`flex items-center gap-2 text-[15px] ${ok ? "text-ok" : "text-[#d39a9a]"}`}>
          <span className={`h-2 w-2 rounded-full ${ok ? "bg-ok" : "bg-[#d39a9a]"}`} />
          {ok ? "Signature valid — the stream continues" : "Signature rejected — the stream stops"}
        </p>
        {!ok && <button type="button" onClick={() => setDraft(signed)} className="btn btn-sm btn-quiet">Restore</button>}
      </div>
      <p className="mt-4 hidden sm:block text-[12px] leading-relaxed text-ash font-mono">ML-DSA-65 · FIPS 204 · public key 1,952 B · signature {sig?.length.toLocaleString("en-US")} B<br />key {fp} · generated in this tab, demo instruction only</p>
    </div>
  );
}

/* ─────────── chapter 4 · claim ─────────── */
function ClaimDemo() {
  const { claim, set } = useQ();
  const run = () => { set({ claim: "travelling" }); setTimeout(() => set({ claim: "sealed" }), 1800); };
  return (
    <div className="mt-7 flex flex-wrap items-center gap-3">
      {claim === "idle" && <button type="button" onClick={run} className="btn btn-primary">Send demo payment</button>}
      {claim === "travelling" && <span className="text-[15px] text-mist">Signing, verifying, sealing…</span>}
      {(claim === "sealed" || claim === "opening") && (
        <button type="button" onClick={() => { set({ claim: "opening" }); setTimeout(() => set({ claim: "claimed" }), 900); }} className="btn btn-primary">Claim as recipient</button>
      )}
      {claim === "claimed" && <button type="button" onClick={() => set({ claim: "idle" })} className="btn btn-quiet">Run again</button>}
      <p className="w-full text-[13px] text-ash">This scene is a demonstration. For real: launch a coin with its fees routed to a Gmail or any email, and the recipient <Link href="/claim/" className="underline">claims in SOL</Link> after signing in.</p>
    </div>
  );
}

export function Chapters() {
  const env = useEnv();
  const wrap = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);
  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    io.observe(el); return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="relative">
      <div className="sticky top-0 h-svh -mb-[100svh] overflow-hidden" aria-hidden="true">
        <img src="/studio-poster.webp" alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${env.ready && env.gl ? "opacity-0" : "opacity-100"}`} />
        {env.ready && env.gl && <Scene portrait={env.portrait} reduce={env.reduce} active={active} />}
        <div className="pointer-events-none absolute inset-0 hidden md:block bg-[linear-gradient(90deg,rgba(8,8,9,0.85)_0%,rgba(8,8,9,0.35)_34%,transparent_55%)]" />
        {/* phones: the copy sits on a soft fade below the scene, not on a card */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] md:hidden bg-[linear-gradient(0deg,#080809_0%,#080809_42%,rgba(8,8,9,0.7)_70%,transparent_100%)]" />
      </div>

      <Section chapter="hero" wide>
        <h1 className="t-display">
          <span className="reveal-line"><span>Anyone.</span></span>
          <span className="reveal-line"><span>Anywhere.</span></span>
        </h1>
        <p className="t-lead mt-6 max-w-[30ch] fade" style={{ animationDelay: "400ms" }}>Send crypto. Route creator fees. Beyond the wallet.</p>
        <div className="mt-8 flex flex-wrap items-center gap-3 fade" style={{ animationDelay: "600ms" }}>
          <Link href="/app/" className="btn btn-primary">Send a payment</Link>
          <Link href="/launch/" className="btn btn-quiet">Launch a coin</Link>
        </div>
      </Section>

      <Section id="send" chapter="send">
        <Kicker n="01" t="Send" />
        <h2 className="t-h2 mt-5">The internet is your address book.</h2>
        <p className="t-lead mt-4">SOL or USDC to an X account, an email, a wallet or a link.</p>
        <SendDemo />
      </Section>

      <Section id="fees" chapter="fees">
        <Kicker n="02" t="QFEES" />
        <h2 className="t-h2 mt-5">Your fees. Their destination.</h2>
        <p className="t-lead mt-4">Route creator revenue to wallets and verified identities.</p>
        <FeesDemo />
      </Section>

      <Section id="verify" chapter="verify">
        <Kicker n="03" t="Post-quantum" />
        <h2 className="t-h2 mt-5">Send today. Secure for tomorrow.</h2>
        <p className="t-lead mt-4">Every instruction is signed. Change one character and it no longer verifies.</p>
        <VerifyDemo />
      </Section>

      <Section id="claim" chapter="claim">
        <Kicker n="04" t="Claims" />
        <h2 className="t-h2 mt-5">No wallet? No problem.</h2>
        <p className="t-lead mt-4">Route fees to a Gmail or any email. They sign in and receive. Apple Pay and Google Pay cards come next.</p>
        <ClaimDemo />
      </Section>

      <Section id="receipt" chapter="receipt">
        <Kicker n="05" t="Receipt" />
        <h2 className="t-h2 mt-5">Money moves differently now.</h2>
        <p className="t-lead mt-4">Every payment ends in a verifiable receipt. Real receipts appear only after a confirmed transaction.</p>
        <div className="mt-8"><Link href="/app/" className="btn btn-primary">Launch app</Link></div>
      </Section>
    </div>
  );
}
