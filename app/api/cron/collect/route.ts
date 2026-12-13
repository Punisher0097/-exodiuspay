import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { keypairFrom } from "@/lib/server/vault";
import { collectFees } from "@/lib/server/chain";
import { signRecord } from "@/lib/server/pq";

export const runtime = "nodejs";
export const maxDuration = 60;

// The fee engine: collects pump.fun creator fees for every live coin into
// its Exodiuspay creator wallet and credits 100% to the recipient's ledger.
// Called by Vercel Cron (or any scheduler) with CRON_SECRET.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse("Unauthorized", { status: 401 });
  const d = db();
  const { data } = await d.from("coins").select("id, creator_secret_enc").eq("status", "live").order("last_collect_at", { ascending: true, nullsFirst: true }).limit(20);
  const out: { coin: string; lamports: number }[] = [];
  for (const c of (data ?? []) as { id: string; creator_secret_enc: string }[]) {
    try {
      const { gained, sig } = await collectFees(keypairFrom(c.creator_secret_enc));
      if (gained > 0 && sig) {
        const recordId = await signRecord("credit", { coin: c.id, lamports: gained, tx: sig });
        await d.from("credits").insert({ coin_id: c.id, lamports: gained, collect_sig: sig, record_id: recordId } as never);
        out.push({ coin: c.id, lamports: gained });
      }
    } catch { /* one coin failing never blocks the others */ }
    await d.from("coins").update({ last_collect_at: new Date().toISOString() } as never).eq("id", c.id);
  }
  return NextResponse.json({ collected: out });
}
