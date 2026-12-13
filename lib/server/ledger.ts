import "server-only";
import { db } from "./db";

export type Claimable = { coinId: string; name: string; symbol: string; mint: string | null; credited: number; paid: number; claimable: number };

/** What each coin routed to this email has earned and what has already gone out. */
export async function claimables(email: string): Promise<Claimable[]> {
  const d = db();
  const { data: coins } = await d.from("coins").select("id, name, symbol, mint").eq("recipient_email", email).eq("status", "live");
  const list = (coins ?? []) as { id: string; name: string; symbol: string; mint: string | null }[];
  if (!list.length) return [];
  const ids = list.map((c) => c.id);
  const [{ data: credits }, { data: payouts }] = await Promise.all([
    d.from("credits").select("coin_id, lamports").in("coin_id", ids),
    d.from("payouts").select("coin_id, lamports, status").in("coin_id", ids).in("status", ["pending", "sent"]),
  ]);
  return list.map((c) => {
    const credited = ((credits ?? []) as { coin_id: string; lamports: number }[]).filter((x) => x.coin_id === c.id).reduce((a, x) => a + Number(x.lamports), 0);
    const paid = ((payouts ?? []) as { coin_id: string; lamports: number }[]).filter((x) => x.coin_id === c.id).reduce((a, x) => a + Number(x.lamports), 0);
    return { coinId: c.id, name: c.name, symbol: c.symbol, mint: c.mint, credited, paid, claimable: Math.max(0, credited - paid) };
  });
}
