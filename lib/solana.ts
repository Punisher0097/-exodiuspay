import { Buffer } from "buffer";
import { Connection, PublicKey, SystemProgram, Transaction, TransactionInstruction, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getAssociatedTokenAddressSync, createAssociatedTokenAccountIdempotentInstruction, createTransferCheckedInstruction } from "@solana/spl-token";

// Solana helpers for the app. Every transaction is simulated before the
// wallet is asked to sign, so nothing reaches the user that would fail.

export const RPC = process.env.NEXT_PUBLIC_RPC_URL || "https://api.mainnet-beta.solana.com";
export const USDC = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
export const PUMP = new PublicKey("6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P");
const METAPLEX = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");

import { short, solscan } from "./activity";
export { short, solscan };

export function toPubkey(s: string): PublicKey | null {
  try { const k = new PublicKey(s.trim()); return PublicKey.isOnCurve(k.toBytes()) || s.trim().length >= 32 ? k : null; } catch { return null; }
}

export function parseAmount(s: string, decimals: number): bigint | null {
  if (!/^\d*(\.\d*)?$/.test(s) || s === "" || s === ".") return null;
  const [i, f = ""] = s.split(".");
  if (f.length > decimals) return null;
  const v = BigInt(i || "0") * 10n ** BigInt(decimals) + BigInt((f + "0".repeat(decimals)).slice(0, decimals) || "0");
  return v > 0n ? v : null;
}

export async function buildSend(conn: Connection, from: PublicKey, to: PublicKey, asset: "SOL" | "USDC", amount: string) {
  const tx = new Transaction();
  if (asset === "SOL") {
    const lamports = parseAmount(amount, 9); if (!lamports) throw new Error("Enter a valid amount.");
    tx.add(SystemProgram.transfer({ fromPubkey: from, toPubkey: to, lamports }));
  } else {
    const units = parseAmount(amount, 6); if (!units) throw new Error("Enter a valid amount.");
    const src = getAssociatedTokenAddressSync(USDC, from), dst = getAssociatedTokenAddressSync(USDC, to, true);
    tx.add(createAssociatedTokenAccountIdempotentInstruction(from, dst, to, USDC));
    tx.add(createTransferCheckedInstruction(src, USDC, dst, from, units, 6));
  }
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash; tx.feePayer = from;
  const fee = await conn.getFeeForMessage(tx.compileMessage(), "confirmed");
  return { tx, fee: fee.value ?? 5000, lastValidBlockHeight };
}

export async function simulate(conn: Connection, tx: Transaction) {
  const r = await conn.simulateTransaction(tx);
  if (r.value.err) {
    const log = (r.value.logs || []).find((l) => /insufficient|error|failed/i.test(l));
    throw new Error(log ? log.replace(/^Program log: /, "") : `Simulation failed: ${JSON.stringify(r.value.err)}`);
  }
}

/* ── pump.fun creator fees ── */

function borshString(buf: Uint8Array, o: number) {
  const len = new DataView(buf.buffer, buf.byteOffset + o, 4).getUint32(0, true);
  return { v: new TextDecoder().decode(buf.slice(o + 4, o + 4 + len)).replace(/\0+$/, "").trim(), o: o + 4 + len };
}

export type CoinInfo = {
  mint: string; name: string; symbol: string; image?: string;
  creator?: string; complete?: boolean; vault?: string; vaultLamports?: number; claimable?: number;
};

export async function lookupCoin(conn: Connection, mintStr: string): Promise<CoinInfo> {
  const mint = new PublicKey(mintStr.trim());
  const [meta] = PublicKey.findProgramAddressSync([new TextEncoder().encode("metadata"), METAPLEX.toBytes(), mint.toBytes()], METAPLEX);
  const [curve] = PublicKey.findProgramAddressSync([new TextEncoder().encode("bonding-curve"), mint.toBytes()], PUMP);
  const [mintAcc, metaAcc, curveAcc] = await conn.getMultipleAccountsInfo([mint, meta, curve]);
  if (!mintAcc) throw new Error("No token found at this address.");
  const info: CoinInfo = { mint: mint.toBase58(), name: "Unknown token", symbol: "" };
  if (metaAcc) {
    const d = metaAcc.data; let o = 1 + 32 + 32;
    const n = borshString(d, o); o = n.o; const s = borshString(d, o); o = s.o; const u = borshString(d, o);
    info.name = n.v || info.name; info.symbol = s.v;
    try { const j = await (await fetch(u.v, { signal: AbortSignal.timeout(4000) })).json(); if (typeof j.image === "string") info.image = j.image; } catch { /* metadata host unreachable: no image */ }
  }
  if (curveAcc && curveAcc.owner.equals(PUMP) && curveAcc.data.length >= 81) {
    const d = curveAcc.data;
    info.complete = d[48] === 1;
    const creator = new PublicKey(d.slice(49, 81));
    info.creator = creator.toBase58();
    const [vault] = PublicKey.findProgramAddressSync([new TextEncoder().encode("creator-vault"), creator.toBytes()], PUMP);
    info.vault = vault.toBase58();
    const bal = await conn.getBalance(vault);
    const rent = await conn.getMinimumBalanceForRentExemption(0);
    info.vaultLamports = bal; info.claimable = Math.max(0, bal - rent);
  }
  return info;
}

async function disc(name: string) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`global:${name}`)));
  return h.slice(0, 8);
}

export async function buildCollect(conn: Connection, creator: PublicKey) {
  const [vault] = PublicKey.findProgramAddressSync([new TextEncoder().encode("creator-vault"), creator.toBytes()], PUMP);
  const [eventAuthority] = PublicKey.findProgramAddressSync([new TextEncoder().encode("__event_authority")], PUMP);
  const ix = new TransactionInstruction({
    programId: PUMP, data: Buffer.from(await disc("collect_creator_fee")),
    keys: [
      { pubkey: creator, isSigner: true, isWritable: true },
      { pubkey: vault, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: eventAuthority, isSigner: false, isWritable: false },
      { pubkey: PUMP, isSigner: false, isWritable: false },
    ],
  });
  const tx = new Transaction().add(ix);
  const { blockhash } = await conn.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash; tx.feePayer = creator;
  return tx;
}

export async function buildSplit(conn: Connection, from: PublicKey, total: string, recipients: { to: PublicKey; pct: number }[]) {
  const lamports = parseAmount(total, 9); if (!lamports) throw new Error("Enter an amount to distribute.");
  const tx = new Transaction();
  let sent = 0n;
  recipients.forEach((r, i) => {
    const part = i === recipients.length - 1 ? lamports - sent : (lamports * BigInt(Math.round(r.pct * 100))) / 10000n;
    sent += part;
    if (part > 0n) tx.add(SystemProgram.transfer({ fromPubkey: from, toPubkey: r.to, lamports: part }));
  });
  const { blockhash } = await conn.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash; tx.feePayer = from;
  return tx;
}

export const sol = (lamports: number) => (lamports / LAMPORTS_PER_SOL).toLocaleString("en-US", { maximumFractionDigits: 6 });

export { pushActivity, readActivity, type Activity } from "./activity";
