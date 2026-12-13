import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { verifyRecord, keyFingerprint } from "@/lib/server/pq";
export const runtime = "nodejs";
// Public receipt check: the record, its ML-DSA-65 signature, and whether it verifies.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = await db().from("records").select("*").eq("id", id).maybeSingle();
  const r = data as { kind: string; payload: Record<string, string | number>; signature: string; key_fp: string; created_at: string } | null;
  if (!r) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  return NextResponse.json({ ...r, valid: verifyRecord(r.payload, r.signature), currentKey: keyFingerprint() });
}
