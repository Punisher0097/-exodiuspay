"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Symbol } from "@/components/brand/Brand";

// The scroll film. One phone in the spotlight, one short line beside it.
// Scrolling drives what happens on the screen: the coin gets named, the
// recipient typed, the launch confirmed, fees arrive, the claim, the receipt.
// Amounts on screen are a demo, labelled as such.

const EXPO = [0.16, 1, 0.3, 1] as const;
const SOFT = [0.4, 0, 0.2, 1] as const;

const STEPS = [
  { h: "The launchpad that pays fees to an email.", s: "Launch a coin for anyone. Every fee it earns goes to their inbox." },
  { h: "Name it.", s: "Picture, name, ticker." },
  { h: "Pick who gets paid.", s: "Any Gmail or email address." },
  { h: "Confirm in your wallet.", s: "One payment of about 0.035 SOL." },
  { h: "Live on pump.fun.", s: "$MOONCAT routes every creator fee to Nora." },
  { h: "Every fee lands in their inbox.", s: "Nora gets an email the moment there is SOL to claim." },
  { h: "Claim with Google.", s: "Nora signs in with her Gmail. No wallet needed, paid out in SOL." },
  { h: "Or with any email, like iCloud.", s: "Mom gets a sign-in link by email. One tap and she can claim." },
  { h: "Signed post-quantum.", s: "Every launch, fee and payout carries an ML-DSA-65 signature anyone can check." },
  { h: "Anyone with an email.", s: "Mom, a friend, your coach. If they have an inbox, they can get paid." },
] as const;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// human typing: each key takes 120–260 ms, a little longer after a space,
// "@" or "." and on the first key. Deterministic, so it looks the same every loop.
function keyTimes(text: string) {
  const out: number[] = []; let t = 0;
  for (let i = 0; i < text.length; i++) {
    const r = Math.abs(Math.sin((i + 1) * 12.9898 + text.length * 78.233)) % 1;
    let d = 0.12 + r * 0.14;
    if (i === 0) d += 0.18;
    if (" @.".includes(text[i - 1] ?? "")) d += 0.16;
    t += d; out.push(t);
  }
  return out;
}
const human = (text: string, sec: number) => {
  const ks = keyTimes(text); let n = 0;
  while (n < ks.length && ks[n] <= sec) n++;
  return text.slice(0, n);
};
const typingDone = (text: string) => keyTimes(text).at(-1)!;

// seconds each step stays on screen
const DUR = [5, 7, 6.2, 5.6, 5, 5.6, 10.5, 13.5, 6, 6.5];
const TOTAL = DUR.reduce((a, b) => a + b, 0);
const at = (t: number) => {
  let x = ((t % TOTAL) + TOTAL) % TOTAL;
  for (let i = 0; i < DUR.length; i++) { if (x < DUR[i]) return { step: i, p: x / DUR[i] }; x -= DUR[i]; }
  return { step: 0, p: 0 };
};
const startOf = (i: number) => DUR.slice(0, i).reduce((a, b) => a + b, 0);

export function PhoneStory() {
  const ref = useRef<HTMLElement>(null);
  const clock = useRef({ t: 0, paused: false, visible: false });
  const [pos, setPos] = useState({ step: 0, p: 0 });
  const [paused, setPaused] = useState(false);

  // plays like a video while on screen; pauses off screen
  useEffect(() => {
    const c = clock.current;
    const io = new IntersectionObserver(([e]) => { c.visible = e.intersectionRatio > 0.35; }, { threshold: [0, 0.35, 0.6] });
    io.observe(ref.current!);
    let raf = 0, last = performance.now(), lastStep = -1, lastP = -1;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (c.visible && !c.paused) c.t += dt;
      const next = at(c.t);
      // re-render only when something visible changes (~30 fps for typing effects)
      if (next.step !== lastStep || Math.abs(next.p - lastP) > 0.002) { lastStep = next.step; lastP = next.p; setPos(next); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const toggle = () => { clock.current.paused = !clock.current.paused; setPaused(clock.current.paused); };
  const jump = (i: number) => { clock.current.t = startOf(i) + 0.001; setPos(at(clock.current.t)); };
  const { step, p } = pos;
  const cur = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <section ref={ref} aria-label="How Exodiuspay works" className="relative bg-ink">
      <div className="relative h-[100svh] min-h-[640px] overflow-hidden bg-[radial-gradient(120%_90%_at_70%_45%,#16254a_0%,#0c1222_45%,#080809_80%)]">
        <div className={`frame relative grid h-full grid-rows-[auto_1fr] items-center gap-4 pb-[calc(96px+env(safe-area-inset-bottom,0px))] pt-[calc(76px+env(safe-area-inset-top,0px))] md:pb-8 md:pt-24 ${last ? "md:gap-8" : "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:grid-rows-1 md:gap-10"}`}>
          {/* the line */}
          <div className={`relative z-10 text-center ${last ? "" : "md:text-left"}`} aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={step}
                initial={{ opacity: 0, filter: "blur(4px)", y: 6 }} animate={{ opacity: 1, filter: "blur(0px)", y: 0 }} exit={{ opacity: 0, filter: "blur(4px)", y: -4 }}
                transition={{ duration: 0.8, ease: SOFT }}>
                <h2 className={`mx-auto max-w-[16ch] text-[clamp(26px,4.6vw,64px)] font-semibold leading-[1.02] tracking-[-0.045em] ${last ? "max-w-none" : "md:mx-0"}`}>{cur.h}</h2>
                <p className={`mx-auto mt-3 max-w-[34ch] text-[clamp(14px,1.4vw,19px)] leading-snug text-mist md:mt-4 ${last ? "" : "md:mx-0"}`}>{cur.s}</p>
              </motion.div>
            </AnimatePresence>
            <div className={`mt-6 hidden items-center gap-3 md:flex ${last ? "justify-center" : ""}`}>
              <button type="button" onClick={toggle} aria-label={paused ? "Play" : "Pause"} className="grid size-8 place-items-center rounded-full border border-line text-[11px] text-mist">{paused ? "▶" : "❚❚"}</button>
              <Progress step={step} p={p} jump={jump} />
            </div>
          </div>

          {/* the phone */}
          <div className="relative flex h-full min-h-0 items-center justify-center">
            {last ? <Crowd p={p} /> : (
              <Phone>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div key={screenKey(step)} className="absolute inset-0"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    transition={{ duration: 0.9, ease: SOFT }}>
                    <Screen step={step} p={p} />
                  </motion.div>
                </AnimatePresence>
              </Phone>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Progress({ step, p, jump }: { step: number; p: number; jump?: (i: number) => void }) {
  return (
    <span className="flex gap-1.5">
      {STEPS.map((x, i) => {
        const fill = i < step ? 1 : i === step ? p : 0;
        const bar = <span className="relative block h-[3px] w-5 overflow-hidden rounded-full bg-white/15"><span className="absolute inset-y-0 left-0 bg-porcelain" style={{ width: `${fill * 100}%` }} /></span>;
        return jump ? <button key={i} type="button" onClick={() => jump(i)} aria-label={`Step ${i + 1}: ${x.h}`} className="py-2">{bar}</button> : <span key={i}>{bar}</span>;
      })}
    </span>
  );
}

// steps 1–4 share one form screen, so it stays put while it fills in
const screenKey = (s: number) => (s >= 1 && s <= 3 ? "form" : `s${s}`);

/* ───────── iPhone 15 Pro frame (393 × 852 screen, scaled to fit) ───────── */

function Phone({ children, size = "h-full max-h-[760px]" }: { children: React.ReactNode; size?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState({ x: 0.6, y: 0.6 });
  useEffect(() => {
    const el = box.current!;
    const fit = () => setK({ x: el.clientWidth / 393, y: el.clientHeight / 852 });
    fit(); const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className={`${size} aspect-[393/852]`}>
      <div className="relative aspect-[393/852] w-full rounded-[13.7%/6.3%] bg-[#1a1a1a] p-[2%] shadow-[0_50px_120px_-30px_rgba(0,0,0,0.9),0_0_0_1px_#2a2a2a,inset_0_0_0_1px_#3a3a3a]">
        <div ref={box} className="relative h-full w-full overflow-hidden rounded-[11.8%/5.4%] bg-black">
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: 393, height: 852, transform: `scale(${k.x}, ${k.y})` }}>
            {children}
            <StatusBar />
            <div className="absolute bottom-[9px] left-1/2 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-white/30" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-[54px] items-center justify-between px-[34px] pt-[6px] text-[16px] font-semibold text-white">
      <span className="num">9:41</span>
      <span className="absolute left-1/2 top-[11px] h-[36px] w-[126px] -translate-x-1/2 rounded-[20px] bg-black" />
      <span className="flex items-center gap-1.5">
        <span className="flex items-end gap-[2px]">{[5, 7, 9, 11].map((h) => <span key={h} className="w-[3px] rounded-[1px] bg-white" style={{ height: h }} />)}</span>
        <span className="ml-1 h-[12px] w-[25px] rounded-[4px] border border-white/50 p-[1.5px]"><span className="block h-full w-[78%] rounded-[2px] bg-white" /></span>
      </span>
    </div>
  );
}

/* ───────── screens ───────── */

function AppBar() {
  return (
    <div className="flex items-center justify-between px-5 pt-[62px]">
      <span className="flex items-center gap-1.5 text-porcelain"><Symbol size={22} /><span className="text-[17px] font-semibold tracking-[-0.04em]">exodiuspay</span></span>
      <span className="rounded-full bg-porcelain px-3.5 py-1.5 text-[13px] font-medium text-ink">Launch</span>
    </div>
  );
}

function Field({ label, value, placeholder, active, prefix }: { label: string; value: string; placeholder: string; active?: boolean; prefix?: string }) {
  return (
    <div>
      <p className="mb-1.5 text-[13px] text-porcelain/85">{label}</p>
      <div className={`flex h-[46px] items-center gap-1.5 rounded-[12px] border px-3.5 text-[15px] ${active ? "border-silver bg-[#141416]" : "border-line bg-[#0f0f11]"}`}>
        {prefix && <span className="text-ash">{prefix}</span>}
        <span className={value ? "text-porcelain" : "text-[#55555c]"}>{value || placeholder}</span>
        {active && <span className="-ml-1 h-[18px] w-[1.5px] bg-porcelain" />}
      </div>
    </div>
  );
}

function CoinArt({ size = 64 }: { size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-[14px] bg-[radial-gradient(circle_at_35%_30%,#e9e9ee,#8d8e96_55%,#3a3b40)]" style={{ width: size, height: size }}>
      <span className="text-[0px]">Moon Cat</span>
      <svg viewBox="0 0 40 40" width={size * 0.62} height={size * 0.62} aria-hidden="true"><circle cx="20" cy="20" r="15" fill="#15161a" /><circle cx="26" cy="15" r="11" fill="#c9cbd3" /><circle cx="15" cy="21" r="1.6" fill="#c9cbd3" /><circle cx="22" cy="25" r="1.1" fill="#c9cbd3" /></svg>
    </span>
  );
}

function Screen({ step, p }: { step: number; p: number }) {
  if (step === 0) return <IntroScreen p={p} />;
  if (step <= 3) return <FormScreen step={step} p={p} />;
  if (step === 4) return <LiveScreen p={p} />;
  if (step === 5) return <LockScreen p={p} />;
  if (step === 6) return <ClaimGoogle sec={p * DUR[6]} />;
  if (step === 7) return <ClaimEmail sec={p * DUR[7]} />;
  return <ReceiptScreen p={p} />;
}

function IntroScreen({ p }: { p: number }) {
  return (
    <div className="h-full bg-ink">
      <AppBar />
      <div className="px-5 pt-10">
        <p className="text-[34px] font-semibold leading-[1.02] tracking-[-0.045em]">Launch a coin.<br /><span className="text-mist">Fees go to an email.</span></p>
        <div className="mt-8 space-y-2.5">
          {["Moon Cat · n•••@gmail.com", "Coach Dave · d•••@icloud.com", "Biscuit · m•••@gmail.com"].map((t, i) => (
            <motion.div key={t} initial={false} animate={{ opacity: p > i * 0.18 ? 1 : 0.25, x: p > i * 0.18 ? 0 : 10 }} transition={{ duration: 0.4, ease: EXPO }}
              className="flex items-center gap-3 rounded-[16px] border border-line bg-[#0f0f11] p-3">
              <CoinArt size={40} /><span className="text-[14px]">{t}</span><span className="ml-auto rounded-full bg-[#7fa38c]/15 px-2 py-0.5 text-[11px] text-[#9fd0ae]">live</span>
            </motion.div>
          ))}
        </div>
        <span className="mt-8 flex h-[50px] items-center justify-center rounded-full bg-porcelain text-[16px] font-medium text-ink">Launch a coin</span>
        <p className="mt-3 text-center text-[11px] text-ash">Demo</p>
      </div>
    </div>
  );
}

function FormScreen({ step, p }: { step: number; p: number }) {
  // step 1: name + ticker type in · step 2: email types in · step 3: wallet sheet slides up
  // seconds into this step; name starts after the image drops in, ticker after a short pause
  const sec = p * DUR[step];
  const NAME = "Moon Cat", TICK = "MOONCAT", MAIL = "nora@gmail.com";
  const tickStart = 0.7 + typingDone(NAME) + 0.55;
  const nameV = step > 1 ? NAME : human(NAME, sec - 0.7), tickV = step > 1 ? TICK : human(TICK, sec - tickStart);
  const mailV = step > 2 ? MAIL : step === 2 ? human(MAIL, sec - 0.6) : "";
  const nameOn = step === 1 && sec > 0.55 && sec < tickStart - 0.3;
  const tickOn = step === 1 && sec >= tickStart - 0.3 && sec < tickStart + typingDone(TICK) + 0.4;
  const mailOn = step === 2 && sec > 0.4 && sec < 0.6 + typingDone(MAIL) + 0.5;
  const img = step > 1 || p > 0.05;
  const sheet = step === 3;
  const confirmed = sheet && p > 0.62;
  return (
    <div className="h-full bg-ink">
      <motion.div animate={{ y: step === 1 ? 0 : -120 }} transition={{ duration: 0.7, ease: EXPO }}>
        <AppBar />
        <div className="space-y-3.5 px-5 pt-5">
          <p className="text-[24px] font-semibold tracking-[-0.035em]">Launch a coin</p>
          <div className="flex items-center gap-3 rounded-[14px] border border-dashed border-[#34343a] p-2.5">
            <motion.span animate={{ scale: img ? 1 : 0.9, opacity: img ? 1 : 0.3 }} transition={{ duration: 0.4, ease: EXPO }}><CoinArt size={52} /></motion.span>
            <span className="text-[14px]">{img ? "mooncat.png" : "Add an image"}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Name" value={nameV} placeholder="Moon Cat" active={nameOn} />
            <Field label="Ticker" prefix="$" value={tickV} placeholder="MOONCAT" active={tickOn} />
          </div>
          <div className={`space-y-3 rounded-[16px] border p-3.5 transition-colors duration-300 ${step === 2 ? "border-silver/50 bg-[#111113]" : "border-line bg-[#0f0f11]"}`}>
            <div className="flex items-center justify-between"><p className="text-[14px] font-medium">Creator fees go to</p><span className="rounded-md bg-porcelain px-1.5 text-[10px] font-semibold text-ink">Gmail</span></div>
            <Field label="Gmail address" value={mailV} placeholder="name@gmail.com" active={mailOn} />
            <p className="text-[11.5px] leading-snug text-ash">100% of this coin&apos;s creator fees are booked to this address. Only a mask like n•••@gmail.com is public.</p>
          </div>
          <div className="space-y-1.5 border-t border-line pt-3 text-[13px]">
            <div className="flex justify-between"><span className="text-mist">Launch fee</span><span className="num">0.035 SOL</span></div>
          </div>
          <motion.span animate={{ scale: sheet && p < 0.2 ? 0.97 : 1 }} className="flex h-[50px] items-center justify-center rounded-full bg-porcelain text-[15px] font-medium text-ink">Launch $MOONCAT</motion.span>
        </div>
      </motion.div>
      <div className="absolute inset-x-0 top-0 z-10 h-[56px] bg-ink" />

      {/* wallet approval sheet */}
      <AnimatePresence>
        {sheet && (
          <>
            <motion.div key="dim" className="absolute inset-0 z-10 bg-black/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div key="sheet" className="absolute inset-x-2 bottom-2 z-10 rounded-[34px] border border-line bg-[#151517] p-5 pb-8"
              initial={{ y: "105%" }} animate={{ y: 0 }} exit={{ y: "105%" }} transition={{ type: "spring", duration: 0.55, bounce: 0.12 }}>
              <div className="mx-auto h-1 w-9 rounded-full bg-white/20" />
              <p className="mt-4 text-center text-[13px] text-mist">Your wallet</p>
              <p className="mt-1 text-center text-[20px] font-semibold tracking-[-0.02em]">Approve transaction</p>
              <div className="mt-5 space-y-2.5 rounded-[18px] bg-ink p-4 text-[14px]">
                <div className="flex justify-between"><span className="text-mist">Send</span><span className="num">0.035 SOL</span></div>
                <div className="flex justify-between"><span className="text-mist">To</span><span className="font-mono text-[12px]">Exodiuspay coin wallet</span></div>
                <div className="flex justify-between"><span className="text-mist">Simulated</span><span className="text-[#9fd0ae]">OK</span></div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <span className="flex h-[48px] items-center justify-center rounded-full bg-raised text-[15px]">Cancel</span>
                <motion.span animate={{ scale: p > 0.45 && p < 0.62 ? 0.96 : 1 }} className="flex h-[48px] items-center justify-center rounded-full bg-porcelain text-[15px] font-medium text-ink">
                  {confirmed ? "✓ Sent" : "Confirm"}
                </motion.span>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      {sheet && <Tap x={290} y={781} at={0.52 * DUR[3]} sec={p * DUR[3]} />}
    </div>
  );
}

function LiveScreen({ p }: { p: number }) {
  return (
    <div className="h-full bg-ink">
      <AppBar />
      <div className="px-5 pt-6 text-center">
        <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease: EXPO }}
          className="mx-auto w-[210px] rounded-[22px] border border-line bg-[#0f0f11] p-2">
          <div className="relative grid aspect-square place-items-center rounded-[16px] bg-raised">
            <CoinArt size={150} />
            <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-ink/85 py-0.5 pl-0.5 pr-2 text-[11px]"><span className="rounded-full bg-porcelain px-1 text-[9px] font-semibold text-ink">Gmail</span>Nora</span>
            <span className="absolute right-2 top-2 rounded-full bg-ink/80 px-1.5 text-[10px] text-mist">now</span>
          </div>
          <p className="px-1 pt-2 text-left text-[14px] font-medium">Moon Cat <span className="font-mono text-[10px] text-ash">MOONCAT</span></p>
        </motion.div>
        <p className="mt-6 text-[24px] font-semibold tracking-[-0.03em]">$MOONCAT is live</p>
        <p className="mt-1.5 text-[14px] text-mist">Its creator fees go to Nora&apos;s email.</p>
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#7fa38c]/15 px-3 py-1 text-[12px] text-[#9fd0ae]"><span className="size-1.5 rounded-full bg-[#9fd0ae]" />Live on pump.fun</span>
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <span className="flex h-[46px] items-center justify-center rounded-full bg-porcelain text-[14px] font-medium text-ink">View coin</span>
          <span className="flex h-[46px] items-center justify-center rounded-full border border-line text-[14px]">Share on X</span>
        </div>
        <motion.p animate={{ opacity: p > 0.4 ? 1 : 0 }} className="mt-6 text-[12px] text-ash">Fee routing active · signed record #1</motion.p>
      </div>
    </div>
  );
}

function LockScreen({ p }: { p: number }) {
  const n = p < 0.25 ? 0 : p < 0.55 ? 1 : 2;
  const amt = [0, 0.42, 1.84][n];
  return (
    <div className="relative h-full bg-[radial-gradient(90%_60%_at_30%_20%,#3a3d48_0%,#15161b_55%,#08080a)]">
      <p className="pt-[96px] text-center text-[17px] font-medium text-white/80">Sunday, December 6</p>
      <p className="text-center text-[96px] font-semibold leading-none tracking-[-0.04em] text-white/95">9:41</p>
      <div className="absolute inset-x-3 top-[330px] space-y-2">
        <AnimatePresence initial={false}>
          {n > 0 && (
            <motion.div key={n} layout initial={{ opacity: 0, y: -16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", duration: 0.5, bounce: 0.18 }}
              className="flex gap-3 rounded-[22px] bg-white/[0.14] p-3.5 backdrop-blur-xl">
              <span className="grid size-[38px] shrink-0 place-items-center rounded-[10px] bg-black text-white"><Symbol size={22} /></span>
              <span className="min-w-0 flex-1">
                <span className="flex justify-between text-[14px] font-semibold text-white"><span>Mail · Exodiuspay</span><span className="text-[12px] font-normal text-white/60">now</span></span>
                <span className="block text-[14px] text-white">You have {amt.toFixed(2)} SOL to claim</span>
                <span className="block text-[13px] text-white/65">Creator fees from $MOONCAT. Sign in to claim.</span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className="absolute inset-x-0 bottom-10 text-center text-[11px] text-white/40">Demo amounts</p>
    </div>
  );
}

/* a fingertip: soft circle that presses in where the "user" taps */
function Tap({ x, y, at, sec }: { x: number; y: number; at: number; sec: number }) {
  const on = sec > at - 0.35 && sec < at + 0.45;
  return (
    <AnimatePresence>
      {on && (
        <motion.span key={at} className="pointer-events-none absolute z-30 size-[44px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/35 ring-1 ring-white/50"
          style={{ left: x, top: y }} initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: [1.25, 0.85, 1] }} exit={{ opacity: 0, scale: 1.1 }}
          transition={{ duration: 0.5, ease: SOFT }} />
      )}
    </AnimatePresence>
  );
}

const fade = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.6, ease: SOFT } } as const;

function Claimable({ who, amount, coin, sending, sent }: { who: string; amount: string; coin: string; sending: boolean; sent: boolean }) {
  return (
    <>
      <p className="text-[13px] text-mist">Signed in as {who}</p>
      <div className="mt-4 rounded-[22px] border border-line bg-[#0f0f11] p-5">
        <p className="text-[13px] text-mist">Claimable</p>
        <p className="num mt-1 text-[46px] font-semibold tracking-[-0.05em]">{sent ? "0.00" : amount} <span className="text-[20px] text-mist">SOL</span></p>
        <p className="mt-1 text-[12px] text-ash">From {coin} · demo</p>
      </div>
      <div className="mt-4 rounded-[18px] border border-line p-4 text-[14px]">
        <p className="text-mist">Send to</p>
        <p className="mt-1">New wallet, created here</p>
        <p className="mt-0.5 font-mono text-[11px] text-ash">7Hq…f3Kd · secret saved ✓</p>
      </div>
      <span className={`mt-5 flex h-[52px] items-center justify-center rounded-full text-[15px] font-medium transition-colors duration-500 ${sent ? "bg-[#7fa38c]/20 text-[#9fd0ae]" : sending ? "bg-raised text-mist" : "bg-porcelain text-ink"}`}>
        {sent ? `✓ ${amount} SOL sent` : sending ? "Sending…" : `Claim ${amount} SOL`}
      </span>
    </>
  );
}

function SignIn({ sec, mail, mailOn, pressGoogle, pressLink }: { sec: number; mail?: string; mailOn?: boolean; pressGoogle?: boolean; pressLink?: boolean }) {
  return (
    <div className="pt-8 text-center">
      <p className="text-[26px] font-semibold tracking-[-0.035em]">Claim your fees</p>
      <p className="mt-2 text-[14px] text-mist">Sign in with the address the fees were sent to.</p>
      <motion.span animate={{ scale: pressGoogle ? 0.97 : 1 }} transition={{ duration: 0.2 }} className="mt-8 flex h-[52px] items-center justify-center gap-2 rounded-full bg-porcelain text-[15px] font-medium text-ink">
        <span className="grid size-5 place-items-center rounded-full border border-ink/30 text-[11px] font-bold">G</span>Continue with Google
      </motion.span>
      <p className="my-4 text-[12px] text-ash">or</p>
      <div className={`flex h-[50px] items-center gap-1 rounded-[14px] border px-4 text-left text-[15px] ${mailOn ? "border-silver bg-[#141416]" : "border-line bg-[#0f0f11]"}`}>
        <span className={mail ? "text-porcelain" : "text-[#55555c]"}>{mail || "you@icloud.com"}</span>{mailOn && <span className="h-[18px] w-[1.5px] bg-porcelain" />}
      </div>
      <motion.span animate={{ scale: pressLink ? 0.97 : 1 }} transition={{ duration: 0.2 }} className="mt-2.5 flex h-[52px] items-center justify-center rounded-full border border-line text-[15px]">Email me a sign-in link</motion.span>
      <span className="hidden">{sec}</span>
    </div>
  );
}

function ClaimGoogle({ sec }: { sec: number }) {
  // 0 sign-in · 1.8 tap Google · 2.2 account sheet · 4.0 tap account · 4.8 signed in · 7.2 tap claim · 7.6 sending · 8.6 sent
  const phase = sec < 2.2 ? "in" : sec < 4.6 ? "sheet" : "bal";
  return (
    <div className="relative h-full bg-ink">
      <AppBar />
      <div className="px-5 pt-6">
        <AnimatePresence mode="wait" initial={false}>
          {phase !== "bal" ? (
            <motion.div key="in" {...fade}><SignIn sec={sec} pressGoogle={sec > 1.8 && sec < 2.3} /></motion.div>
          ) : (
            <motion.div key="bal" {...fade}><Claimable who="nora@gmail.com" amount="1.84" coin="$MOONCAT" sending={sec > 7.6 && sec < 8.6} sent={sec >= 8.6} /></motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* account chooser */}
      <AnimatePresence>
        {phase === "sheet" && (
          <>
            <motion.div key="dim" className="absolute inset-0 z-10 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} />
            <motion.div key="sheet" className="absolute inset-x-2 bottom-2 z-10 rounded-[34px] bg-[#f4f4f6] p-6 pb-9 text-[#1b1b1f]"
              initial={{ y: "105%" }} animate={{ y: 0 }} exit={{ y: "105%" }} transition={{ type: "spring", duration: 0.8, bounce: 0.08 }}>
              <div className="mx-auto h-1 w-9 rounded-full bg-black/15" />
              <p className="mt-5 text-center text-[13px] text-[#5f6068]">Sign in with Google</p>
              <p className="mt-1 text-center text-[21px] font-semibold tracking-[-0.02em]">Choose an account</p>
              <p className="text-center text-[13px] text-[#5f6068]">to continue to Exodiuspay</p>
              <motion.div animate={{ backgroundColor: sec > 3.9 ? "#e3e4e8" : "#ffffff" }} transition={{ duration: 0.25 }} className="mt-5 flex items-center gap-3 rounded-[16px] p-3.5">
                <span className="grid size-10 place-items-center rounded-full bg-[#3b5b7a] text-[16px] font-semibold text-white">N</span>
                <span><span className="block text-[15px] font-medium">Nora</span><span className="block text-[13px] text-[#5f6068]">nora@gmail.com</span></span>
              </motion.div>
              <div className="mt-2 rounded-[16px] bg-white p-3.5 text-[14px] text-[#5f6068]">Use another account</div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <Tap x={196} y={276} at={2.0} sec={sec} />
      <Tap x={150} y={716} at={4.0} sec={sec} />
      <Tap x={196} y={471} at={7.3} sec={sec} />
    </div>
  );
}

function ClaimEmail({ sec }: { sec: number }) {
  // 0.9 tap field · 1.2 type · tap send ≈4.4 · inbox screen 4.8 · notification 6.4 · tap 8.0 · signed in 8.6 · tap claim 10.8 · sending 11.2 · sent 12.2
  const MAIL = "mom@icloud.com";
  const typeAt = 1.2, sendAt = typeAt + typingDone(MAIL) + 0.8;
  const phase = sec < sendAt + 0.4 ? "in" : sec < 8.4 ? "check" : "bal";
  const note = sec > 6.4 && sec < 8.3;
  return (
    <div className="relative h-full bg-ink">
      <AppBar />
      <div className="px-5 pt-6">
        <AnimatePresence mode="wait" initial={false}>
          {phase === "in" && (
            <motion.div key="in" {...fade}>
              <SignIn sec={sec} mail={sec > typeAt ? human(MAIL, sec - typeAt) : ""} mailOn={sec > 0.9 && sec < sendAt - 0.3} pressLink={sec > sendAt - 0.1 && sec < sendAt + 0.3} />
            </motion.div>
          )}
          {phase === "check" && (
            <motion.div key="check" {...fade} className="pt-16 text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full border border-line text-[26px]">✉</span>
              <p className="mt-6 text-[24px] font-semibold tracking-[-0.03em]">Check your inbox</p>
              <p className="mt-2 text-[14px] leading-relaxed text-mist">We sent a sign-in link to<br />mom@icloud.com. It works for 15 minutes.</p>
            </motion.div>
          )}
          {phase === "bal" && (
            <motion.div key="bal" {...fade}><Claimable who="mom@icloud.com" amount="0.96" coin="$GARDEN" sending={sec > 11.2 && sec < 12.2} sent={sec >= 12.2} /></motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* mail notification banner */}
      <AnimatePresence>
        {note && (
          <motion.div key="note" className="absolute inset-x-3 top-[58px] z-20 flex gap-3 rounded-[22px] bg-[#2a2b30]/95 p-3.5 shadow-[0_20px_40px_-10px_rgba(0,0,0,0.7)] backdrop-blur-xl"
            initial={{ y: -120, opacity: 0 }} animate={{ y: 0, opacity: 1, scale: sec > 7.9 ? 0.98 : 1 }} exit={{ y: -40, opacity: 0 }} transition={{ type: "spring", duration: 0.8, bounce: 0.12 }}>
            <span className="grid size-[38px] shrink-0 place-items-center rounded-[10px] bg-[#3d8bfd] text-[18px] text-white">✉</span>
            <span className="min-w-0 flex-1">
              <span className="flex justify-between text-[14px] font-semibold text-white"><span>Mail</span><span className="text-[12px] font-normal text-white/60">now</span></span>
              <span className="block text-[14px] text-white">Exodiuspay · Your sign-in link</span>
              <span className="block text-[13px] text-white/65">Tap to sign in and claim 0.96 SOL.</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <Tap x={196} y={377} at={0.9} sec={sec} />
      <Tap x={196} y={439} at={sendAt} sec={sec} />
      <Tap x={196} y={100} at={8.0} sec={sec} />
      <Tap x={196} y={471} at={10.9} sec={sec} />
    </div>
  );
}

function ReceiptScreen({ p }: { p: number }) {
  const hex = "3f9a0c71d24e88b5a6107e93c4f21d0b6e5a9c38f7124de09b6a1c35e8f40a72d91c6b3e05f87a24c19e6d3b0a58f2c7";
  const ok = p > 0.55;
  return (
    <div className="h-full bg-ink">
      <AppBar />
      <div className="px-5 pt-6">
        <p className="text-[24px] font-semibold tracking-[-0.035em]">Receipt</p>
        <div className="mt-4 space-y-2.5 rounded-[20px] border border-line bg-[#0f0f11] p-4 text-[14px]">
          {[["Payout", "1.84 SOL"], ["To", "n•••@gmail.com"], ["Coin", "$MOONCAT"], ["Algorithm", "ML-DSA-65 · FIPS 204"]].map(([a, b]) => (
            <div key={a} className="flex justify-between"><span className="text-mist">{a}</span><span>{b}</span></div>
          ))}
        </div>
        <p className="mt-5 text-[12px] text-mist">Signature · 3,309 bytes</p>
        <div className="mt-2 h-[150px] overflow-hidden rounded-[14px] bg-[#0b0b0d] p-3 font-mono text-[10.5px] leading-[1.5] text-ash">
          <motion.div animate={{ y: -p * 220 }} transition={{ duration: 0.3, ease: "linear" }}>
            {Array.from({ length: 16 }, (_, i) => <div key={i} className="break-all">{hex.slice(i * 3) + hex.slice(0, i * 3)}</div>)}
          </motion.div>
        </div>
        <motion.div animate={{ opacity: ok ? 1 : 0.35 }} className={`mt-5 flex items-center gap-3 rounded-[18px] border p-4 ${ok ? "border-[#7fa38c]/40 bg-[#7fa38c]/10" : "border-line"}`}>
          <span className={`grid size-9 place-items-center rounded-full text-[16px] ${ok ? "bg-[#9fd0ae] text-ink" : "bg-raised text-ash"}`}>{ok ? "✓" : "…"}</span>
          <span><span className="block text-[15px] font-medium">{ok ? "Signature valid" : "Verifying…"}</span><span className="block text-[12px] text-mist">Checked against Exodiuspay&apos;s public key</span></span>
        </motion.div>
      </div>
    </div>
  );
}

/* ───────── last step: a row of phones ───────── */

function Crowd({ p }: { p: number }) {
  const people = [["Dad", "d•••@gmail.com", "0.62"], ["Lena", "l•••@icloud.com", "2.10"], ["Sam", "s•••@gmail.com", "0.18"], ["Mom", "m•••@gmail.com", "1.84"]];
  return (
    <div className="flex h-full w-full items-center justify-center gap-3 md:gap-5">
      {people.map(([n, m, a], i) => (
        <motion.div key={n} className={i > 1 ? "hidden sm:block" : ""} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: i % 2 ? 18 : 0 }} transition={{ duration: 0.7, delay: i * 0.08, ease: EXPO }}>
          <Phone size="h-[min(46svh,440px)]">
            <div className="h-full" style={{ background: `radial-gradient(90% 60% at 30% 20%, ${["#2c3a3a", "#3a2c34", "#2c3040", "#33302a"][i]} 0%, #101114 60%)` }}>
              <p className="pt-[110px] text-center text-[90px] font-semibold leading-none tracking-[-0.04em] text-white/95">9:41</p>
              <motion.div animate={{ opacity: p > 0.1 + i * 0.12 ? 1 : 0, y: p > 0.1 + i * 0.12 ? 0 : -14 }} transition={{ duration: 0.45, ease: EXPO }}
                className="mx-3 mt-24 flex gap-3 rounded-[22px] bg-white/[0.14] p-4">
                <span className="grid size-[44px] shrink-0 place-items-center rounded-[11px] bg-black text-white"><Symbol size={26} /></span>
                <span className="text-[17px] text-white">{a} SOL to claim<span className="block text-[14px] text-white/60">{m}</span></span>
              </motion.div>
            </div>
          </Phone>
          <p className="mt-3 text-center text-[14px] font-medium">{n}</p>
          <p className="text-center font-mono text-[11px] text-[#9fd0ae]">+{a} SOL</p>
        </motion.div>
      ))}
    </div>
  );
}
