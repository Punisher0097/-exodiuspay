import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { Keypair } from "@solana/web3.js";

// Custodial keys (creator wallets, mint keys) are stored only encrypted.
// AES-256-GCM; the 32-byte key lives in QPAY_VAULT_KEY (base64), never in the database.
function key() {
  const k = Buffer.from(process.env.QPAY_VAULT_KEY || "", "base64");
  if (k.length !== 32) throw new Error("QPAY_VAULT_KEY must be 32 bytes, base64.");
  return k;
}
export function seal(secret: Uint8Array) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(secret), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
export function open(sealed: string) {
  const b = Buffer.from(sealed, "base64"), d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return new Uint8Array(Buffer.concat([d.update(b.subarray(28)), d.final()]));
}
export const keypairFrom = (sealed: string) => Keypair.fromSecretKey(open(sealed));
