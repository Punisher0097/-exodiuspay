"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark, X_URL, XIcon } from "@/components/brand/Brand";
import { ArrowUpRight, Rocket, Inbox, Compass } from "lucide-react";

// Compact, product-first navigation. Desktop: one quiet bar. Phone: a
// native-feeling bottom bar so sending is always one tap away.

export const NAV = [
  { href: "/launch/", label: "Launch", Icon: Rocket },
  { href: "/app/", label: "Send", Icon: ArrowUpRight },
  { href: "/claim/", label: "Claim", Icon: Inbox },
  { href: "/explore/", label: "Explore", Icon: Compass },
];

export function Nav({ solid = false }: { solid?: boolean }) {
  const path = usePathname();
  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] ${solid ? "bg-ink/85 backdrop-blur-xl border-b border-line" : "bg-gradient-to-b from-ink/80 to-transparent"}`}>
        <div className="frame h-16 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr]">
          <Link href="/" className="justify-self-start text-porcelain" aria-label="Exodiuspay home"><Wordmark size={19} /></Link>
          <nav aria-label="Primary" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV.map((n) => (
                <li key={n.label}>
                  <Link href={n.href} className={`px-3.5 py-2 text-[14px] tracking-[-0.01em] transition-colors ${path === n.href ? "text-porcelain" : "text-mist hover:text-porcelain"}`}>{n.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="justify-self-end flex items-center gap-2">
            <a href={X_URL} target="_blank" rel="noreferrer" aria-label="Exodiuspay on X" className="grid size-10 place-items-center rounded-full text-mist transition-colors hover:text-porcelain active:scale-[0.96]"><XIcon size={17} /></a>
            <Link href="/security/" className="hidden xl:inline px-3 text-[14px] text-mist hover:text-porcelain transition-colors">Security</Link>
            {path !== "/app/" && <Link href="/app/" className="btn btn-sm btn-quiet hidden md:inline-flex whitespace-nowrap">Send crypto</Link>}
            {path !== "/launch/" && <Link href="/launch/" className="btn btn-sm btn-primary hidden md:inline-flex whitespace-nowrap">Launch a coin</Link>}
          </div>
        </div>
      </header>
      <nav aria-label="Primary" className="md:hidden fixed inset-x-0 bottom-0 z-50 border-t border-line bg-ink/92 backdrop-blur-xl pb-[env(safe-area-inset-bottom,0px)]">
        <ul className="grid grid-cols-4">
          {NAV.map(({ href, label, Icon }) => {
            const on = path === href;
            return (
              <li key={label}>
                <Link href={href} aria-current={on ? "page" : undefined}
                  className={`flex h-[58px] flex-col items-center justify-center gap-1 text-[11px] tracking-[-0.005em] transition-colors duration-150 active:scale-[0.96] ${on ? "text-porcelain" : "text-ash active:text-mist"}`}>
                  <Icon size={21} strokeWidth={on ? 2 : 1.6} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
