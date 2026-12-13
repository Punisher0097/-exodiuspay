import Link from "next/link";
import { ArrowUpRight, Rocket } from "lucide-react";
import { LivingCard } from "./LivingCard";

// First screen: the living card, one line, and the two things Exodiuspay does.
const PATHS = [
  { href: "/launch/", Icon: Rocket, title: "Launch a coin", line: "Its creator fees go to any Gmail or email. They claim in SOL, no wallet needed.", cta: "Launch a coin" },
  { href: "/app/", Icon: ArrowUpRight, title: "Send crypto", line: "Send SOL or USDC to a wallet now. To an email or X account next.", cta: "Send crypto" },
];

export function Hero() {
  return (
    <section className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-ink pt-[calc(84px+env(safe-area-inset-top,0px))] pb-28 md:pb-16">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[40%] h-[60vmin] w-[90vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(196,196,204,0.10),transparent)]" />
      <LivingCard />
      <div className="frame relative mt-10 text-center md:mt-12">
        <h1 className="t-display mx-auto max-w-[15ch]">Money that finds its owner.</h1>
        <p className="t-lead mx-auto mt-4 max-w-[40ch] text-mist">Two things, done properly. Every record signed post-quantum.</p>
        <div className="mx-auto mt-8 grid max-w-[760px] gap-3 text-left sm:grid-cols-2">
          {PATHS.map(({ href, Icon, title, line }, i) => (
            <Link key={href} href={href}
              className={`group flex flex-col rounded-[20px] border p-5 transition-[transform,background-color,border-color] duration-200 active:scale-[0.98] ${i === 0 ? "border-porcelain/20 bg-porcelain/[0.06]" : "border-line bg-ink-2"} [@media(hover:hover)_and_(pointer:fine)]:hover:border-porcelain/35`}>
              <span className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-full bg-porcelain text-ink"><Icon size={18} strokeWidth={2} aria-hidden="true" /></span>
                <span aria-hidden="true" className="text-ash transition-transform duration-200 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5">→</span>
              </span>
              <span className="mt-4 text-[19px] font-semibold tracking-[-0.03em]">{title}</span>
              <span className="mt-1.5 text-[14px] leading-snug text-mist">{line}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
