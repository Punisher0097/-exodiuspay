"use client";

import { useEffect, useRef, useState } from "react";
import { Symbol } from "@/components/brand/Brand";

// The Exodiuspay living card. A titanium card whose engraved fibre ribbon is
// always in motion; a liquid edge sweeps across it and turns it into the
// phone-wallet face (Apple Pay / Google Pay, coming soon), then back into
// the next finish. Drag to scrub, ← → to step, space to pause.

const VARIANTS = [
  { name: "Titanium", bg: "linear-gradient(135deg,#123278 0%,#081739 46%,#173d8c 100%)", a: "#f4f8ff", b: "#7fa6e8", edge: "#a9c6ff" },
  { name: "Obsidian", bg: "linear-gradient(135deg,#14181e 0%,#0a0c10 50%,#141a22 100%)", a: "#d9ecff", b: "#5e7d9c", edge: "#b8d6f2" },
  { name: "Graphite", bg: "linear-gradient(135deg,#24221f 0%,#121110 48%,#1d1b19 100%)", a: "#f1e6d2", b: "#8c7d66", edge: "#d9ccb5" },
] as const;
const LAST4 = ["2048", "7311", "5126"];

const HOLD_A = 2.4, SWEEP = 1.7, HOLD_B = 2.0; // seconds
const CYCLE = HOLD_A + SWEEP + HOLD_B + SWEEP;
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** progress of the wallet face (0 = card, 1 = wallet) at time t within a cycle */
function coverAt(t: number) {
  const c = ((t % CYCLE) + CYCLE) % CYCLE;
  if (c < HOLD_A) return 0;
  if (c < HOLD_A + SWEEP) return ease((c - HOLD_A) / SWEEP);
  if (c < HOLD_A + SWEEP + HOLD_B) return 1;
  return 1 - ease((c - HOLD_A - SWEEP - HOLD_B) / SWEEP);
}

export function LivingCard() {
  const wrap = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const ribbon = useRef<HTMLCanvasElement>(null);
  const wallet = useRef<HTMLDivElement>(null);
  const strands = useRef<SVGSVGElement>(null);
  const [variant, setVariant] = useState(0);
  const [paused, setPaused] = useState(false);
  const st = useRef({ t: 0, cover: 0, paused: false, drag: null as null | { x: number; cover: number }, resumeAt: 0, variant: 0, reduce: false });

  useEffect(() => {
    const s = st.current;
    s.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cv = ribbon.current!, ctx = cv.getContext("2d")!;
    let raf = 0, last = performance.now(), visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(wrap.current!);

    const size = () => {
      const r = card.current!.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    };
    size();
    const ro = new ResizeObserver(size); ro.observe(card.current!);

    const drawRibbon = (t: number) => {
      const W = cv.width, H = cv.height, v = VARIANTS[s.variant];
      ctx.clearRect(0, 0, W, H);
      const g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, v.b); g.addColorStop(0.45, v.a); g.addColorStop(1, v.b);
      ctx.strokeStyle = g; ctx.lineWidth = Math.max(0.6, W / 900); ctx.globalAlpha = 0.62;
      const N = 64, STEPS = 96;
      for (let i = 0; i <= N; i++) {
        const k = i / N - 0.5;
        ctx.beginPath();
        for (let j = 0; j <= STEPS; j++) {
          const u = j / STEPS, x = u * W;
          // a twisting band: the cross-section rotates along the card, so lines bunch and spread like a ribbon of fibre
          const centre = H * (0.6 + 0.16 * Math.sin(u * Math.PI * 1.6 + t * 0.35) - 0.08 * u);
          const width = H * (0.2 + 0.07 * Math.sin(u * Math.PI * 1.1 - t * 0.27));
          const twist = Math.cos(u * Math.PI * 1.35 + t * 0.22);
          const y = centre + k * width * (0.25 + 0.75 * Math.abs(twist)) * (twist >= 0 ? 1 : -1) + Math.sin(u * 9 + i * 0.12 + t) * H * 0.004;
          if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const front = (cover: number, t: number) => {
      const el = card.current!, W = el.clientWidth, H = el.clientHeight;
      const fx = W * (1 - cover);
      const pts: string[] = [], path: [number, number][] = [];
      for (let y = 0; y <= H; y += H / 40) {
        const amp = Math.sin(cover * Math.PI) * W * 0.03 + 2;
        const x = fx + amp * Math.sin(y * 0.045 + t * 2.6) + amp * 0.5 * Math.sin(y * 0.11 - t * 1.7);
        pts.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`); path.push([x, y]);
      }
      wallet.current!.style.clipPath = cover <= 0.001 ? "inset(0 0 0 100%)" : cover >= 0.999 ? "none" : `polygon(${W + 2}px -2px, ${pts.join(",")}, ${W + 2}px ${H + 2}px)`;
      const svg = strands.current!;
      svg.style.opacity = cover > 0.01 && cover < 0.99 ? "1" : "0";
      svg.querySelectorAll("path").forEach((p, i) => {
        const off = (i - 2.5) * 2.6;
        p.setAttribute("d", "M" + path.map(([x, y]) => `${(x + off + Math.sin(y * 0.08 + i) * 1.5).toFixed(1)} ${y.toFixed(1)}`).join(" L"));
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!visible) { raf = requestAnimationFrame(tick); return; }
      if (!s.paused && !s.drag && !s.reduce && now > s.resumeAt) {
        const prev = coverAt(s.t);
        s.t += dt;
        s.cover = coverAt(s.t);
        // switch finish while the wallet face fully covers the card
        if (prev >= 1 && s.cover < 1) { s.variant = (s.variant + 1) % VARIANTS.length; setVariant(s.variant); }
      }
      drawRibbon(s.reduce ? 2 : now / 1000);
      front(s.cover, now / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
  }, []);

  // scrubbing: drag across the card, or step with the arrow keys
  const seekTo = (cover: number) => {
    const s = st.current;
    s.cover = Math.min(1, Math.max(0, cover));
    // put the clock where the sweep reaches this point, so playback continues from here
    s.t = Math.floor(s.t / CYCLE) * CYCLE + HOLD_A + SWEEP * s.cover;
    s.resumeAt = performance.now() + 1800;
  };
  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    st.current.drag = { x: e.clientX, cover: st.current.cover };
  };
  const onMove = (e: React.PointerEvent) => {
    const s = st.current, el = card.current!;
    if (s.drag) { seekTo(s.drag.cover - (e.clientX - s.drag.x) / el.clientWidth); return; }
    if (e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -8, ry = ((e.clientX - r.left) / r.width - 0.5) * 10;
    el.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  };
  const onUp = () => { st.current.drag = null; st.current.resumeAt = performance.now() + 1500; };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { seekTo(st.current.cover + 0.1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { seekTo(st.current.cover - 0.1); e.preventDefault(); }
    else if (e.key === " ") { st.current.paused = !st.current.paused; setPaused(st.current.paused); e.preventDefault(); }
  };

  const v = VARIANTS[variant];
  return (
    <div ref={wrap} className="relative" style={{ perspective: "1400px" }}>
      <div
        role="region" tabIndex={0} aria-roledescription="animated card"
        aria-label={`Exodiuspay ${v.name} card turning into its phone-wallet face. Drag or use arrow keys to scrub; space ${paused ? "plays" : "pauses"}.`}
        onKeyDown={onKey} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onPointerLeave={() => { if (card.current && !st.current.drag) card.current.style.transform = ""; }}
        className="relative mx-auto w-[min(86vw,560px)] cursor-grab active:cursor-grabbing select-none outline-none [touch-action:pan-y] focus-visible:[&>div]:shadow-[0_0_0_2px_#c4c4cc]"
      >
        <div ref={card} className="relative aspect-[1.586] w-full overflow-hidden rounded-[clamp(16px,3.6vw,26px)] transition-transform duration-300 ease-out shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9),inset_0_0_0_1px_rgba(255,255,255,0.08),inset_0_1px_0_rgba(255,255,255,0.14)]"
          style={{ transformStyle: "preserve-3d" }}>
          {/* card face */}
          <div className="absolute inset-0 transition-[background] duration-700" style={{ background: v.bg }}>
            <canvas ref={ribbon} className="absolute inset-0 h-full w-full" aria-hidden="true" />
            <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.018)_0_1px,transparent_1px_3px)]" aria-hidden="true" />
            <div className="absolute left-[6.5%] top-[11%] flex items-center gap-2 text-porcelain">
              <Symbol size={26} /><span className="text-[clamp(18px,3.4vw,26px)] font-semibold tracking-[-0.045em]">exodiuspay</span>
            </div>
            {/* EMV chip */}
            <div className="absolute left-[7%] top-[41%] h-[15%] w-[11%] rounded-[18%] bg-[linear-gradient(135deg,#e9e9ee,#9fa0a8_45%,#d8d8de_70%,#8b8c94)] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.25)]" aria-hidden="true">
              <div className="absolute inset-[18%] rounded-[12%] border border-black/25" /><div className="absolute left-1/2 top-0 h-full w-px bg-black/20" /><div className="absolute top-1/2 left-0 w-full h-px bg-black/20" />
            </div>
            <div className="absolute bottom-[10%] left-[7%] font-mono text-[clamp(11px,2vw,15px)] tracking-[0.18em] text-porcelain/85">•••• {LAST4[variant]}</div>
            <div className="absolute bottom-[10%] right-[7%] font-mono text-[clamp(9px,1.5vw,11px)] tracking-[0.16em] text-porcelain/55">{v.name.toUpperCase()}</div>
          </div>

          {/* phone-wallet face, revealed by the liquid edge */}
          <div ref={wallet} className="absolute inset-0" style={{ clipPath: "inset(0 0 0 100%)" }}>
            <WalletCard last4={LAST4[(variant + 1) % LAST4.length]} />
          </div>

          {/* fibre strands riding the edge */}
          <svg ref={strands} className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-200" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => (
              <path key={i} fill="none" stroke={i % 2 ? v.edge : "#f5f5f7"} strokeOpacity={0.35 + (i % 3) * 0.2} strokeWidth={i === 2 ? 1.6 : 1} />
            ))}
          </svg>
          {/* glass sheen */}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.10)_0%,rgba(255,255,255,0)_38%,rgba(255,255,255,0)_70%,rgba(255,255,255,0.05)_100%)]" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

/* The Exodiuspay wallet card: one card, split in two. The top half is the Apple Pay
   side, the bottom half the Google Pay side. Names in plain text, no Apple or
   Google marks: these cards need a card partner and are not live yet. */
function WalletCard({ last4 }: { last4: string }) {
  return (
    <div className="absolute inset-0">
      {/* Apple Pay half */}
      <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden" style={{ background: "linear-gradient(120deg,#0f2a66 0%,#071433 50%,#13357d 100%)" }}>
        <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.025)_0_1px,transparent_1px_3px)]" aria-hidden="true" />
        <div className="absolute -inset-x-1/4 top-[30%] h-[40%] -rotate-[6deg] bg-white/[0.06] blur-2xl" aria-hidden="true" />
        <div className="absolute left-[6.5%] top-[22%] flex items-center gap-2 text-porcelain">
          <Symbol size={26} /><span className="text-[clamp(18px,3.4vw,26px)] font-semibold tracking-[-0.045em]">exodiuspay</span>
        </div>
        <span className="absolute bottom-[16%] right-[7%] text-[clamp(16px,3vw,24px)] font-semibold tracking-[-0.03em] text-porcelain">Apple Pay</span>
      </div>

      {/* Google Pay half */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden" style={{ background: "linear-gradient(120deg,#6ea2ff 0%,#2f6fe8 50%,#5b93ff 100%)" }}>
        <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(0,0,0,0.03)_0_1px,transparent_1px_3px)]" aria-hidden="true" />
        <div className="absolute -inset-x-1/4 top-[20%] h-[40%] -rotate-[6deg] bg-white/50 blur-2xl" aria-hidden="true" />
        <span className="absolute right-[7%] top-[16%] text-[clamp(16px,3vw,24px)] font-semibold tracking-[-0.03em] text-white">Google Pay</span>
        <div className="absolute bottom-[20%] left-[7%] font-mono text-[clamp(11px,2vw,15px)] tracking-[0.18em] text-white/85">•••• {last4}</div>
      </div>

      {/* seam */}
      <div className="absolute inset-x-0 top-1/2 h-px bg-black/40" aria-hidden="true" />
      <div className="absolute inset-x-0 top-[calc(50%+1px)] h-px bg-white/40" aria-hidden="true" />

      {/* chip and contactless sit across the seam, on both halves */}
      <div className="absolute left-[7%] top-1/2 h-[15%] w-[11%] -translate-y-1/2 rounded-[18%] bg-[linear-gradient(135deg,#e9e9ee,#9fa0a8_45%,#d8d8de_70%,#8b8c94)] shadow-[0_2px_6px_rgba(0,0,0,0.35),inset_0_0_0_1px_rgba(0,0,0,0.25)]" aria-hidden="true">
        <div className="absolute inset-[18%] rounded-[12%] border border-black/25" /><div className="absolute left-1/2 top-0 h-full w-px bg-black/20" /><div className="absolute top-1/2 left-0 w-full h-px bg-black/20" />
      </div>
      <svg className="absolute left-[20.5%] top-1/2 h-[10%] -translate-y-1/2 text-[#8d8e96]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M8.5 8.5a5 5 0 0 1 0 7" /><path d="M12 6a8.5 8.5 0 0 1 0 12" /><path d="M15.5 3.5a12 12 0 0 1 0 17" />
      </svg>
    </div>
  );
}
