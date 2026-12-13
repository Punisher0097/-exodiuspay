"use client";

import { AnimatePresence, motion } from "motion/react";
import { useQ, type Chapter } from "@/lib/store";
import { Symbol } from "@/components/brand/Brand";

// The Exodiuspay interface as it appears on the phone: real, live DOM rendered at
// 390 × 844 CSS px and mapped onto the screen in 3D, synchronised with the
// website's active chapter and the visitor's inputs.

const ease = [0.23, 1, 0.32, 1] as const;
const RT_LABEL = { x: "X account", email: "Email", wallet: "Solana wallet", link: "Claim link" } as const;

function StatusBar() {
  return (
    <div className="flex items-center justify-between px-8 pt-[18px] text-[15px] font-semibold text-porcelain">
      <span className="num">9:41</span>
      <span className="absolute left-1/2 top-[11px] -translate-x-1/2 h-[34px] w-[122px] rounded-full bg-black" />
      <span className="flex items-center gap-1.5">
        <span className="flex items-end gap-[2px]">{[5, 7, 9, 11].map((h) => <span key={h} className="w-[3px] rounded-[1px] bg-porcelain" style={{ height: h }} />)}</span>
        <span className="ml-1 h-[12px] w-[24px] rounded-[4px] border border-porcelain/60 p-[1.5px]"><span className="block h-full w-[80%] rounded-[2px] bg-porcelain" /></span>
      </span>
    </div>
  );
}

function Header({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="flex items-center justify-between px-6 pt-6">
      <div className="flex items-center gap-2 text-porcelain"><Symbol size={22} /><span className="text-[17px] font-semibold tracking-[-0.04em]">exodiuspay</span></div>
      <div className="text-right">
        <div className="text-[13px] text-mist">{title}</div>
        {sub && <div className="text-[11px] text-ash font-mono">{sub}</div>}
      </div>
    </div>
  );
}

function SendScreen() {
  const { amount, asset, rtype, recipient } = useQ();
  return (
    <div className="flex h-full flex-col px-6 pb-8">
      <div className="mt-14 text-center">
        <div className="text-[13px] text-ash tracking-[0.12em] uppercase font-mono">You send</div>
        <div className="mt-3 flex items-baseline justify-center gap-2">
          <motion.span key={amount} initial={{ opacity: 0.4, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease }}
            className="num text-[76px] font-semibold tracking-[-0.06em] leading-none text-porcelain">{amount || "0"}</motion.span>
          <span className="text-[22px] font-medium text-mist">{asset}</span>
        </div>
        <div className="mt-3 text-[13px] text-ash">No price feed connected · amounts in {asset}</div>
      </div>
      <div className="mt-10 rounded-[22px] bg-[#111113] p-5 shadow-[inset_0_0_0_1px_#232326]">
        <div className="text-[12px] text-ash font-mono uppercase tracking-[0.12em]">To · {RT_LABEL[rtype]}</div>
        <div className="mt-2 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[#1d1d20] text-[15px] font-semibold text-silver">{rtype === "link" ? "↗" : (recipient.replace(/[@\W]/g, "")[0] || "?").toUpperCase()}</span>
          <span className="text-[20px] font-medium tracking-[-0.02em] text-porcelain truncate">{recipient || "—"}</span>
        </div>
        <div className="mt-4 h-px bg-[#232326]" />
        <div className="mt-3 flex justify-between text-[13px]"><span className="text-ash">Delivery</span><span className="text-mist">{rtype === "wallet" ? "Direct on Solana" : "Secure claim"}</span></div>
        <div className="mt-1.5 flex justify-between text-[13px]"><span className="text-ash">Instruction</span><span className="text-mist">ML-DSA-65 signed</span></div>
      </div>
      <div className="mt-auto grid h-[56px] place-items-center rounded-[16px] bg-gradient-to-b from-[#fafafa] to-[#d6d6db] text-[17px] font-semibold text-[#0b0b0c]">Review payment</div>
    </div>
  );
}

function FeesScreen() {
  const routes = useQ((s) => s.routes);
  return (
    <div className="flex h-full flex-col px-6 pb-8">
      <div className="mt-12">
        <div className="text-[13px] text-ash tracking-[0.12em] uppercase font-mono">Creator fees · demo</div>
        <div className="mt-2 flex items-baseline gap-2"><span className="num text-[58px] font-semibold tracking-[-0.06em] leading-none">12.48</span><span className="text-[20px] text-mist">SOL</span></div>
        <div className="mt-2 text-[13px] text-ash">$QDEMO · bonding curve vault</div>
      </div>
      <div className="mt-8 space-y-3">
        {routes.map((r, i) => (
          <motion.div layout key={r.label} transition={{ duration: 0.35, ease }} className="rounded-[18px] bg-[#111113] p-4 shadow-[inset_0_0_0_1px_#232326]">
            <div className="flex items-center justify-between">
              <span className="text-[16px] font-medium">{r.label}</span>
              <span className="num text-[16px] text-silver">{r.pct}%</span>
            </div>
            <div className="mt-3 h-[3px] rounded-full bg-[#232326] overflow-hidden">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-[#8e8e96] to-[#e8e8ec]" animate={{ width: `${r.pct}%` }} transition={{ duration: 0.4, ease }} />
            </div>
            <div className="mt-2 num text-[12px] text-ash">{((12.48 * r.pct) / 100).toFixed(2)} SOL · {i === 0 ? "verified X identity" : i === 1 ? "wallet" : "wallet"}</div>
          </motion.div>
        ))}
      </div>
      <div className="mt-auto grid h-[56px] place-items-center rounded-[16px] bg-gradient-to-b from-[#fafafa] to-[#d6d6db] text-[17px] font-semibold text-[#0b0b0c]">Distribute</div>
    </div>
  );
}

function VerifyScreen() {
  const { verified, amount, asset, recipient } = useQ();
  return (
    <div className="flex h-full flex-col px-6 pb-8">
      <div className="mt-12 text-[13px] text-ash tracking-[0.12em] uppercase font-mono">Payment instruction</div>
      <div className="mt-4 rounded-[18px] bg-[#0d0d0f] p-4 font-mono text-[13px] leading-[1.8] text-mist shadow-[inset_0_0_0_1px_#232326]">
        <div><span className="text-ash">amount </span>{amount} {asset}</div>
        <div className="truncate"><span className="text-ash">to </span>{recipient}</div>
        <div><span className="text-ash">alg </span>ML-DSA-65</div>
        <div><span className="text-ash">sig </span>3,309 bytes</div>
      </div>
      <div className="mt-8 flex flex-col items-center">
        <div className={`grid h-24 w-24 place-items-center rounded-full transition-colors duration-500 ${verified ? "bg-[#7fa38c]/12 shadow-[inset_0_0_0_1px_rgba(127,163,140,0.45)]" : "bg-[#2a1717] shadow-[inset_0_0_0_1px_#5b2b2b]"}`}>
          <span className={`text-[34px] ${verified ? "text-ok" : "text-[#c98b8b]"}`}>{verified ? "✓" : "✕"}</span>
        </div>
        <div className="mt-4 text-[22px] font-semibold tracking-[-0.03em]">{verified ? "Signature valid" : "Signature rejected"}</div>
        <div className="mt-1 text-[14px] text-ash text-center px-6">{verified ? "The instruction is exactly what was signed." : "The signed data was changed. The payment stops here."}</div>
      </div>
    </div>
  );
}

function ClaimScreen({ side }: { side: "sender" | "recipient" }) {
  const { claim, amount, asset, set } = useQ();
  if (side === "sender") {
    return (
      <div className="flex h-full flex-col px-6 pb-8">
        <div className="mt-14 text-center">
          <div className="text-[13px] text-ash tracking-[0.12em] uppercase font-mono">Sent to</div>
          <div className="mt-2 text-[26px] font-semibold tracking-[-0.03em]">mara@studio.io</div>
          <div className="mt-6 num text-[64px] font-semibold tracking-[-0.06em] leading-none">{amount}<span className="ml-2 text-[20px] text-mist">{asset}</span></div>
        </div>
        <div className="mt-10 space-y-3 text-[14px]">
          {[["Signed", true], ["Verified", claim !== "idle"], ["Waiting for claim", claim === "sealed" || claim === "opening"], ["Claimed", claim === "claimed"]].map(([l, on]) => (
            <div key={l as string} className="flex items-center gap-3"><span className={`h-2 w-2 rounded-full ${on ? "bg-porcelain" : "bg-[#2a2a2d]"}`} /><span className={on ? "text-porcelain" : "text-ash"}>{l as string}</span></div>
          ))}
        </div>
        <div className="mt-auto text-center text-[12px] text-ash font-mono">SIMULATED · NO FUNDS MOVE</div>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col px-6 pb-8">
      <AnimatePresence mode="wait" initial={false}>
        {claim === "claimed" ? (
          <motion.div key="r" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, ease }} className="mt-16 text-center">
            <Symbol size={44} className="mx-auto text-silver" />
            <div className="mt-5 text-[24px] font-semibold tracking-[-0.03em]">Claimed</div>
            <div className="mt-2 num text-[48px] font-semibold tracking-[-0.05em]">{amount} <span className="text-[18px] text-mist">{asset}</span></div>
            <div className="mt-3 text-[13px] text-ash">To a new wallet · demo receipt</div>
          </motion.div>
        ) : claim === "idle" || claim === "travelling" ? (
          <motion.div key="w" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-24 text-center text-[15px] text-ash">No wallet on this phone.<br />Nothing to install yet.</motion.div>
        ) : (
          <motion.div key="s" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease }} className="mt-12 flex flex-col">
            <div className="text-[13px] text-ash tracking-[0.12em] uppercase font-mono">Payment invitation</div>
            <div className="mt-3 text-[28px] font-semibold leading-[1.05] tracking-[-0.04em]">Someone sent you something.</div>
            <div className="mt-8 rounded-[22px] bg-[#111113] p-5 shadow-[inset_0_0_0_1px_#232326]">
              <div className="num text-[44px] font-semibold tracking-[-0.05em]">{amount} <span className="text-[18px] text-mist">{asset}</span></div>
              <div className="mt-2 text-[13px] text-ash">For mara@studio.io · expires in 7 days</div>
            </div>
            <button type="button" onClick={() => { set({ claim: "opening" }); setTimeout(() => set({ claim: "claimed" }), 900); }}
              className="mt-6 grid h-[52px] place-items-center rounded-[16px] bg-gradient-to-b from-[#fafafa] to-[#d6d6db] text-[16px] font-semibold text-[#0b0b0c] pointer-events-auto">
              {claim === "opening" ? "Opening…" : "Verify email & claim"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ReceiptScreen() {
  const { amount, asset, recipient } = useQ();
  return (
    <div className="flex h-full flex-col px-6 pb-8">
      <div className="mt-14 flex flex-col items-center text-center">
        <Symbol size={52} className="text-silver" />
        <div className="mt-6 text-[13px] text-ash tracking-[0.12em] uppercase font-mono">Receipt · simulated</div>
        <div className="mt-3 num text-[60px] font-semibold tracking-[-0.06em] leading-none">{amount}<span className="ml-2 text-[20px] text-mist">{asset}</span></div>
        <div className="mt-2 text-[15px] text-mist">to {recipient}</div>
      </div>
      <div className="mt-10 space-y-2.5 rounded-[20px] bg-[#111113] p-5 text-[13px] shadow-[inset_0_0_0_1px_#232326]">
        {[["Status", "Demo — not on-chain"], ["Instruction", "ML-DSA-65 · valid"], ["Network fee", "shown at review"], ["Receipt id", "qp_demo_7f3a"]].map(([k, v]) => (
          <div key={k} className="flex justify-between"><span className="text-ash">{k}</span><span className="text-mist font-mono">{v}</span></div>
        ))}
      </div>
    </div>
  );
}

const SCREENS: Record<Chapter, () => React.ReactElement> = {
  hero: SendScreen, send: SendScreen, fees: FeesScreen, verify: VerifyScreen, claim: () => <ClaimScreen side="sender" />, receipt: ReceiptScreen,
};

export function PhoneScreen({ side = "sender" }: { side?: "sender" | "recipient" }) {
  const chapter = useQ((s) => s.chapter);
  const Screen = side === "recipient" ? () => <ClaimScreen side="recipient" /> : SCREENS[chapter];
  const key = side === "recipient" ? "recipient" : chapter === "hero" ? "send" : chapter;
  return (
    <div className="relative h-[844px] w-[390px] overflow-hidden rounded-[56px] bg-[#070708] text-porcelain select-none" style={{ fontFamily: "var(--font-geist-sans)" }}>
      <StatusBar />
      <Header title={side === "recipient" ? "Invitation" : key === "fees" ? "Creator Fees" : key === "verify" ? "Security" : key === "receipt" ? "Activity" : "Send"} sub={side === "recipient" ? "mara@studio.io" : undefined} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={key} className="absolute inset-x-0 bottom-0 top-[120px]"
          initial={{ opacity: 0, y: 14, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
          transition={{ duration: 0.38, ease }}>
          <Screen />
        </motion.div>
      </AnimatePresence>
      <div className="absolute bottom-2 left-1/2 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-porcelain/70" />
      {/* glass: a faint diagonal sheen only, never over the content's legibility */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(118deg,rgba(255,255,255,0.05)_0%,rgba(255,255,255,0)_32%)]" />
    </div>
  );
}
