import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { db } from "@/lib/server/db";
import { keypairFrom } from "@/lib/server/vault";
import { conn, launchOnPump, LAUNCH_FUNDING } from "@/lib/server/chain";
import { signRecord } from "@/lib/server/pq";

export const runtime = "nodejs";
export const maxDuration = 60;

type Coin = { id: string; name: string; symbol: string; metadata_uri: string; status: string; creator_pubkey: string; creator_secret_enc: string; mint_secret_enc: string; mint: string; recipient_email: string; recipient_provider: string };

// Step 2: once the creator wallet holds the launch funding, launch on pump.fun.
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = db();
  const { data } = await d.from("coins").select("*").eq("id", id).single();
  const coin = data as Coin | null;
  if (!coin) return NextResponse.json({ error: "Launch not found." }, { status: 404 });
  if (coin.status === "live") return NextResponse.json({ ok: true, mint: coin.mint });
  if (coin.status !== "awaiting_funding") return NextResponse.json({ error: `Launch is ${coin.status}.` }, { status: 409 });

  const creator = keypairFrom(coin.creator_secret_enc), mint = keypairFrom(coin.mint_secret_enc);
  const balance = await conn().getBalance(creator.publicKey);
  if (balance < LAUNCH_FUNDING * 0.98) return NextResponse.json({ error: "Funding not received yet.", balance }, { status: 402 });

  // claim the launch atomically: a second request can't launch twice
  const { data: locked } = await d.from("coins").update({ status: "launching" } as never).eq("id", id).eq("status", "awaiting_funding").select("id");
  if (!locked?.length) return NextResponse.json({ error: "Launch already in progress." }, { status: 409 });

  try {
    const devBuy = Math.max(0, (balance - LAUNCH_FUNDING) / 1e9 - 0.002);
    const sig = await launchOnPump(creator, mint, { name: coin.name, symbol: coin.symbol, uri: coin.metadata_uri }, Number(devBuy.toFixed(4)));
    const recordId = await signRecord("launch", {
      coin: coin.id, mint: coin.mint, creator: coin.creator_pubkey, provider: coin.recipient_provider,
      recipient: createHash("sha256").update(coin.recipient_email).digest("hex"), tx: sig,
    });
    await d.from("coins").update({ status: "live", launch_sig: sig } as never).eq("id", id);
    return NextResponse.json({ ok: true, mint: coin.mint, sig, record: recordId });
  } catch (e) {
    await d.from("coins").update({ status: "failed", error: (e as Error).message?.slice(0, 300) } as never).eq("id", id);
    return NextResponse.json({ error: (e as Error).message || "Launch failed." }, { status: 500 });
  }
}
