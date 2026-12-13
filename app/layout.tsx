import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Exodiuspay — Anyone. Anywhere.", template: "%s — Exodiuspay" },
  description: "Send crypto to anyone, anywhere. Route creator fees. Post-quantum signed payment instructions on Solana.",
  icons: { icon: "/favicon.svg" },
  openGraph: { title: "Exodiuspay — Anyone. Anywhere.", description: "Send crypto. Route creator fees. Beyond the wallet.", type: "website", siteName: "Exodiuspay" },
};
export const viewport: Viewport = { themeColor: "#080809", colorScheme: "dark", width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}<Analytics /></body>
    </html>
  );
}
