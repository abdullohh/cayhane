import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif" };

/** Serves admin-uploaded images from UPLOAD_DIR. Names are server-generated UUIDs; anything else is rejected. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp|avif)$/.test(name)) return new NextResponse(null, { status: 404 });
  try {
    const file = await fs.readFile(path.join(/*turbopackIgnore: true*/ path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./.data/uploads"), name));
    return new NextResponse(file, { headers: { "Content-Type": TYPES[path.extname(name)], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
