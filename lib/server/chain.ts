import "server-only";
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, VersionedTransaction, LAMPORTS_PER_SOL } from "@solana/web3.js";

export const conn = () => new Connection(process.env.SOLANA_RPC_URL || process.env.NEXT_PUBLIC_RPC_URL || "https://api.mainnet-beta.solana.com", "confirmed");
/** SOL the launcher sends to the new creator wallet: covers pump.fun's create rent and fees plus the optional first buy. */
export const LAUNCH_FUNDING = 0.035 * LAMPORTS_PER_SOL;
/** kept in every creator wallet so it stays rent-exempt and can pay future collect fees */
export const RESERVE = 0.003 * LAMPORTS_PER_SOL;

const PUMPPORTAL = "https://pumpportal.fun/api/trade-local";

/** Upload token metadata. Tries pump.fun's IPFS endpoint first (as pump.fun's own UI does);
 *  if that refuses server requests, stores the image + metadata JSON in Exodiuspay's public Supabase bucket. */
export async function uploadMetadata(m: { name: string; symbol: string; description: string; image: Blob; twitter?: string; website?: string }) {
  try {
    const f = new FormData();
    f.append("file", m.image, "image.png");
    f.append("name", m.name); f.append("symbol", m.symbol); f.append("description", m.description);
    f.append("twitter", m.twitter || ""); f.append("telegram", ""); f.append("website", m.website || ""); f.append("showName", "true");
    const r = await fetch("https://pump.fun/api/ipfs", { method: "POST", body: f, headers: { Origin: "https://pump.fun", Referer: "https://pump.fun/create" } });
    if (r.ok) { const j = await r.json(); if (j?.metadataUri) return { uri: j.metadataUri as string, image: (j.metadata?.image as string) || null }; }
    console.warn("pump.fun ipfs refused", r.status);
  } catch (e) { console.warn("pump.fun ipfs error", (e as Error).message); }
  return uploadToSupabase(m);
}

async function uploadToSupabase(m: { name: string; symbol: string; description: string; image: Blob; twitter?: string; website?: string }) {
  const { db } = await import("./db");
  const s = db().storage;
  const bucket = "coin-meta";
  await s.createBucket(bucket, { public: true }).catch(() => {});
  const id = crypto.randomUUID();
  const ext = (m.image.type.split("/")[1] || "png").replace("jpeg", "jpg").replace(/[^a-z0-9]/g, "");
  const img = await s.from(bucket).upload(`${id}.${ext}`, m.image, { contentType: m.image.type, upsert: false });
  if (img.error) throw new Error(`Metadata upload failed (image: ${img.error.message}).`);
  const imageUrl = s.from(bucket).getPublicUrl(`${id}.${ext}`).data.publicUrl;
  const json = { name: m.name, symbol: m.symbol, description: m.description, image: imageUrl, showName: true, createdOn: "https://exodiuspay.xyz",
    ...(m.twitter ? { twitter: m.twitter } : {}), ...(m.website ? { website: m.website } : {}) };
  const meta = await s.from(bucket).upload(`${id}.json`, new Blob([JSON.stringify(json)], { type: "application/json" }), { contentType: "application/json", upsert: false });
  if (meta.error) throw new Error(`Metadata upload failed (json: ${meta.error.message}).`);
  return { uri: s.from(bucket).getPublicUrl(`${id}.json`).data.publicUrl, image: imageUrl as string | null };
}

/** Build, sign and send pump.fun's create transaction via PumpPortal's local-transaction API. */
export async function launchOnPump(creator: Keypair, mint: Keypair, meta: { name: string; symbol: string; uri: string }, devBuySol: number) {
  const r = await fetch(PUMPPORTAL, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicKey: creator.publicKey.toBase58(), action: "create", tokenMetadata: meta, mint: mint.publicKey.toBase58(), denominatedInSol: "true", amount: devBuySol, slippage: 10, priorityFee: 0.0005, pool: "pump" }),
  });
  if (r.status !== 200) throw new Error(`Launch transaction could not be built (${r.status}): ${(await r.text()).slice(0, 160)}`);
  const tx = VersionedTransaction.deserialize(new Uint8Array(await r.arrayBuffer()));
  tx.sign([mint, creator]);
  const c = conn();
  const sig = await c.sendTransaction(tx, { maxRetries: 3 });
  const res = await c.confirmTransaction(sig, "confirmed");
  if (res.value.err) throw new Error("pump.fun rejected the launch.");
  return sig;
}

/** Collect every creator fee owed to this wallet (bonding curve and PumpSwap). Returns lamports gained. */
export async function collectFees(creator: Keypair) {
  const c = conn();
  const before = await c.getBalance(creator.publicKey);
  const r = await fetch(PUMPPORTAL, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicKey: creator.publicKey.toBase58(), action: "collectCreatorFee", priorityFee: 0.000005 }),
  });
  if (r.status !== 200) return { gained: 0, sig: null as string | null };
  const tx = VersionedTransaction.deserialize(new Uint8Array(await r.arrayBuffer()));
  tx.sign([creator]);
  const sim = await c.simulateTransaction(tx);
  if (sim.value.err) return { gained: 0, sig: null }; // nothing to collect yet
  const sig = await c.sendTransaction(tx, { maxRetries: 3 });
  const res = await c.confirmTransaction(sig, "confirmed");
  if (res.value.err) return { gained: 0, sig: null };
  const after = await c.getBalance(creator.publicKey);
  return { gained: Math.max(0, after - before), sig };
}

export async function paySol(from: Keypair, to: PublicKey, lamports: number) {
  const c = conn();
  const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: from.publicKey, toPubkey: to, lamports }));
  const { blockhash, lastValidBlockHeight } = await c.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash; tx.feePayer = from.publicKey;
  tx.sign(from);
  const sig = await c.sendRawTransaction(tx.serialize(), { maxRetries: 3 });
  const res = await c.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, "confirmed");
  if (res.value.err) throw new Error("Payout transaction failed.");
  return sig;
}
