// Real post-quantum signatures in the browser: ML-DSA-65 (FIPS 204) via
// @noble/post-quantum. Used for the demonstration instruction only.

export type Instruction = { v: 1; amount: string; asset: string; to: string; nonce: string };

export const canonical = (i: Instruction) => new TextEncoder().encode(JSON.stringify([i.v, i.amount, i.asset, i.to, i.nonce]));

export async function fingerprint(bytes: Uint8Array) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes as BufferSource));
  return Array.from(h.slice(0, 8)).map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase().replace(/(.{4})/g, "$1 ").trim();
}

export async function signer() {
  const { ml_dsa65 } = await import("@noble/post-quantum/ml-dsa.js");
  const seed = crypto.getRandomValues(new Uint8Array(32));
  const keys = ml_dsa65.keygen(seed);
  return {
    publicKey: keys.publicKey,
    sign: (i: Instruction) => ml_dsa65.sign(canonical(i), keys.secretKey),
    verify: (sig: Uint8Array, i: Instruction) => ml_dsa65.verify(sig, canonical(i), keys.publicKey),
  };
}
