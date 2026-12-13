import { NextResponse } from "next/server";
import { Keypair, PublicKey } from "@solana/web3.js";
import { db, normEmail, isEmail } from "@/lib/server/db";
import { seal } from "@/lib/server/vault";
import { LAUNCH_FUNDING, uploadMetadata } from "@/lib/server/chain";

export const runtime = "nodejs";

// Step 1 of a launch: validate, upload metadata, create the qpay-held creator
// wallet and the mint key. The launcher then funds the creator wallet from
// their own wallet; step 2 (/api/launch/[id]) launches on pump.fun.
export async function POST(req: Request) {
  try {
    const f = await req.formData();
    const name = String(f.get("name") || "").trim().slice(0, 32);
    const symbol = String(f.get("symbol") || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
    const description = String(f.get("description") || "").trim().slice(0, 500);
    const email = normEmail(String(f.get("recipientEmail") || ""));
    const provider = String(f.get("provider") || "");
    const launchedBy = String(f.get("launchedBy") || "");
    const image = f.get("image");
    if (!name || !symbol) return NextResponse.json({ error: "Name and ticker are required." }, { status: 400 });
    if (!isEmail(email)) return NextResponse.json({ error: "Enter the recipient's email address." }, { status: 400 });
    if (provider !== "google" && provider !== "email") return NextResponse.json({ error: "Choose Google or email." }, { status: 400 });
    if (!(image instanceof Blob) || image.size === 0 || image.size > 2_000_000 || !/^image\//.test(image.type)) return NextResponse.json({ error: "Add a coin image (PNG/JPG/GIF, up to 2 MB)." }, { status: 400 });
    try { new PublicKey(launchedBy); } catch { return NextResponse.json({ error: "Connect your wallet first." }, { status: 400 }); }

    const { uri: metadataUri, image: imageUrl } = await uploadMetadata({ name, symbol, description, image, twitter: String(f.get("twitter") || ""), website: String(f.get("website") || "") });
    const creator = Keypair.generate(), mint = Keypair.generate();
    const { data, error } = await db().from("coins").insert({
      name, symbol, description, recipient_email: email, recipient_provider: provider, launched_by: launchedBy, metadata_uri: metadataUri, image_url: imageUrl,
      creator_pubkey: creator.publicKey.toBase58(), creator_secret_enc: seal(creator.secretKey),
      mint: mint.publicKey.toBase58(), mint_secret_enc: seal(mint.secretKey),
    } as never).select("id").single();
    if (error) throw error;
    return NextResponse.json({ id: (data as { id: string }).id, creator: creator.publicKey.toBase58(), mint: mint.publicKey.toBase58(), fundLamports: LAUNCH_FUNDING });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message || "Launch could not be prepared." }, { status: 500 });
  }
}
