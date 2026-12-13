import "server-only";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { createHash } from "node:crypto";
import { db } from "./db";

// Exodiuspay's post-quantum signing key. Every ledger event (launch, credit,
// payout) is signed with ML-DSA-65 (FIPS 204); anyone can verify a receipt
// against the published public key at /verify.
let keys: { publicKey: Uint8Array; secretKey: Uint8Array } | null = null;
function k() {
  if (keys) return keys;
  const seed = Buffer.from(process.env.QPAY_PQ_SEED || "", "base64");
  if (seed.length !== 32) throw new Error("QPAY_PQ_SEED must be 32 bytes, base64.");
  return (keys = ml_dsa65.keygen(new Uint8Array(seed)));
}
export const canonical = (o: Record<string, string | number>) =>
  new TextEncoder().encode(JSON.stringify(Object.keys(o).sort().map((key) => [key, String(o[key])])));
export const publicKeyB64 = () => Buffer.from(k().publicKey).toString("base64");
export const keyFingerprint = () => createHash("sha256").update(k().publicKey).digest("hex").slice(0, 16).toUpperCase();

export async function signRecord(kind: "launch" | "credit" | "payout", payload: Record<string, string | number>) {
  const sig = ml_dsa65.sign(canonical(payload), k().secretKey);
  const { data, error } = await db().from("records")
    .insert({ kind, payload, signature: Buffer.from(sig).toString("base64"), key_fp: keyFingerprint() } as never)
    .select("id").single();
  if (error) throw error;
  return (data as { id: string }).id;
}
export function verifyRecord(payload: Record<string, string | number>, signatureB64: string) {
  return ml_dsa65.verify(new Uint8Array(Buffer.from(signatureB64, "base64")), canonical(payload), k().publicKey);
}
