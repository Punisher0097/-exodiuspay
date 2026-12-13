import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";

export const runtime = "nodejs";

// Holds a launch draft's image while the launcher hops from their phone browser into the
// wallet app's browser (which shares no storage). Returns a public URL the new page refetches.
export async function POST(req: Request) {
  try {
    const f = await req.formData();
    const image = f.get("image");
    if (!(image instanceof Blob) || image.size === 0 || image.size > 2_000_000 || !/^image\/(png|jpeg|gif|webp)$/.test(image.type))
      return NextResponse.json({ error: "Invalid image." }, { status: 400 });
    const s = db().storage, bucket = "coin-meta";
    await s.createBucket(bucket, { public: true }).catch(() => {});
    const path = `drafts/${crypto.randomUUID()}.${image.type.split("/")[1].replace("jpeg", "jpg")}`;
    const up = await s.from(bucket).upload(path, image, { contentType: image.type });
    if (up.error) throw up.error;
    return NextResponse.json({ url: s.from(bucket).getPublicUrl(path).data.publicUrl });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message || "Draft could not be saved." }, { status: 500 });
  }
}
