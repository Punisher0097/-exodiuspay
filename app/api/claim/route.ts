import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { PublicKey } from "@solana/web3.js";
import { auth } from "@/auth";
import { db, normEmail } from "@/lib/server/db";
import { claimables } from "@/lib/server/ledger";
import { keypairFrom } from "@/lib/server/vault";
import { conn, paySol, RESERVE } from "@/lib/server/chain";
import { signRecord } from "@/lib/server/pq";

export const runtime = "nodejs";
export const maxDuration = 60;

// Identity checks shared by GET and POST: a verified address, and — once a
// claim has been made — the same provider account as the first time.
async function identity() {
  const s = await auth();
  if (!s?.user?.email || !s.provider || !s.providerSub) return { error: "Sign in with Google or an email link.", status: 401 as const };
  if (!s.emailVerified) return { error: "Your provider hasn't verified this email address.", status: 403 as const };
  const email = normEmail(s.user.email);
  if (email.endsWith("@privaterelay.appleid.com")) return { error: "Apple hid your email. Sign out and sign in again choosing “Share My Email”, so we can match the address the sender used.", status: 403 as const };
  const { data: bound } = await db().from("claimants").select("provider, provider_sub").eq("email", email).maybeSingle();
  const b = bound as { provider: string; provider_sub: string } | null;
  if (b && (b.provider !== s.provider || b.provider_sub !== s.providerSub)) return { error: "These fees are bound to a different account for this address.", status: 403 as const };
  return { email, provider: s.provider, sub: s.providerSub, bound: !!b };
}

export async function GET() {
  const id = await identity();
  if ("error" in id) return NextResponse.json({ error: id.error }, { status: id.status });
  return NextResponse.json({ email: id.email, provider: id.provider, items: await claimables(id.email) });
}

export async function POST(req: Request) {
  const id = await identity();
  if ("error" in id) return NextResponse.json({ error: id.error }, { status: id.status });
  let dest: PublicKey;
  try { dest = new PublicKey(String((await req.json()).destination || "").trim()); } catch { return NextResponse.json({ error: "Enter a valid Solana address." }, { status: 400 }); }
  const d = db();
  if (!id.bound) {
    const { error } = await d.from("claimants").insert({ email: id.email, provider: id.provider, provider_sub: id.sub } as never);
    if (error && !String(error.message).includes("duplicate")) return NextResponse.json({ error: "Could not bind your account." }, { status: 500 });
  }

  const results: { coin: string; lamports: number; sig?: string; record?: string; error?: string }[] = [];
  for (const item of await claimables(id.email)) {
    if (item.claimable <= 0) continue;
    const { data: coin } = await d.from("coins").select("creator_secret_enc").eq("id", item.coinId).single();
    if (!coin) continue;
    const kp = keypairFrom((coin as unknown as { creator_secret_enc: string }).creator_secret_enc);
    const available = (await conn().getBalance(kp.publicKey)) - RESERVE - 5000;
    const lamports = Math.min(item.claimable, available);
    if (lamports <= 0) continue;
    // one payout in flight per recipient (unique index): concurrent or replayed requests fail here
    const { data: p, error } = await d.from("payouts").insert({ email: id.email, coin_id: item.coinId, lamports, destination: dest.toBase58() } as never).select("id").single();
    if (error) { results.push({ coin: item.coinId, lamports: 0, error: "Another claim is already in progress." }); break; }
    const payoutId = (p as { id: string }).id;
    try {
      const sig = await paySol(kp, dest, lamports);
      const record = await signRecord("payout", { payout: payoutId, coin: item.coinId, lamports, to: dest.toBase58(), recipient: createHash("sha256").update(id.email).digest("hex"), tx: sig });
      await d.from("payouts").update({ status: "sent", sig, record_id: record } as never).eq("id", payoutId);
      results.push({ coin: item.coinId, lamports, sig, record });
    } catch (e) {
      await d.from("payouts").update({ status: "failed", error: (e as Error).message?.slice(0, 200) } as never).eq("id", payoutId);
      results.push({ coin: item.coinId, lamports: 0, error: "Payout failed; nothing was deducted." });
    }
  }
  return NextResponse.json({ results });
}
