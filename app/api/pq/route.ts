import { NextResponse } from "next/server";
import { publicKeyB64, keyFingerprint } from "@/lib/server/pq";
export const runtime = "nodejs";
export async function GET() {
  try { return NextResponse.json({ alg: "ML-DSA-65", standard: "FIPS 204", fingerprint: keyFingerprint(), publicKey: publicKeyB64() }); }
  catch { return NextResponse.json({ error: "Signing key not configured." }, { status: 503 }); }
}
