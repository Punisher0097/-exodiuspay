import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
export const runtime = "nodejs";
export const revalidate = 30;

// Coins launched before image URLs were stored: read the image from their metadata once and save it.
async function backfill(ids: string[]) {
  if (!ids.length) return {} as Record<string, string>;
  const { data } = await db().from("coins").select("id, metadata_uri").in("id", ids);
  const out: Record<string, string> = {};
  await Promise.all(((data ?? []) as { id: string; metadata_uri: string | null }[]).map(async (c) => {
    if (!c.metadata_uri) return;
    try {
      const j = await fetch(c.metadata_uri, { signal: AbortSignal.timeout(4000) }).then((r) => r.json());
      if (typeof j?.image === "string" && /^https?:\/\//.test(j.image)) {
        out[c.id] = j.image;
        await db().from("coins").update({ image_url: j.image } as never).eq("id", c.id);
      }
    } catch {}
  }));
  return out;
}

// Test launches: kept in the database (their fees stay claimable) but not listed publicly.
const HIDDEN_MINTS = new Set(["BUFBzXwKwCofywVw4etFcdXAMKg4kyNrcgT8LeHjAPaf"]);

export async function GET() {
  try {
    const { data } = await db().from("public_coins").select("*").order("created_at", { ascending: false }).limit(60);
    const coins = ((data ?? []) as { id: string; image_url: string | null; mint: string | null }[]).filter((c) => !c.mint || !HIDDEN_MINTS.has(c.mint));
    const filled = await backfill(coins.filter((c) => !c.image_url).map((c) => c.id).slice(0, 10));
    return NextResponse.json({ coins: coins.map((c) => ({ ...c, image_url: c.image_url || filled[c.id] || null })) });
  } catch { return NextResponse.json({ coins: [], unconfigured: true }); }
}
