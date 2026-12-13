// Local activity (this browser only) — kept free of Solana libraries so the
// Activity page stays light.
export const short = (s: string, n = 4) => (s.length > 2 * n + 1 ? `${s.slice(0, n)}…${s.slice(-n)}` : s);
export const solscan = (sig: string) => `https://solscan.io/tx/${sig}`;
export type Activity = { kind: "send" | "split" | "collect"; sig: string; at: number; summary: string };
export function pushActivity(a: Activity) {
  try { const l: Activity[] = JSON.parse(localStorage.getItem("qpay-activity") || "[]"); l.unshift(a); localStorage.setItem("qpay-activity", JSON.stringify(l.slice(0, 50))); } catch {}
}
export function readActivity(): Activity[] { try { return JSON.parse(localStorage.getItem("qpay-activity") || "[]"); } catch { return []; } }
