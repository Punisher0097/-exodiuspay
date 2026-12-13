import { NextResponse } from "next/server";
import { isEmail, normEmail } from "@/lib/server/db";
import { linkToken, sendLink } from "@/lib/server/magic";

export const runtime = "nodejs";
// Sends a sign-in link. The answer is the same whether or not fees exist for
// the address, so nobody can probe who has been sent money.
export async function POST(req: Request) {
  const email = normEmail(String((await req.json().catch(() => ({}))).email || ""));
  if (!isEmail(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  try {
    const origin = process.env.AUTH_URL || new URL(req.url).origin;
    await sendLink(email, `${origin.replace(/\/$/, "")}/claim/?token=${encodeURIComponent(await linkToken(email))}`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 503 });
  }
}
