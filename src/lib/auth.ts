import "server-only";
import crypto from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { createSessionToken, readSessionToken, SESSION_COOKIE, SESSION_TTL_S } from "./session";

const scrypt = promisify(crypto.scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>;
export async function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `scrypt:${salt}:${(await scrypt(pw, salt, 64)).toString("hex")}`;
}

export async function verifyPassword(pw: string, stored: string) {
  const [, salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const got = await scrypt(pw, salt, 64);
  const want = Buffer.from(hash, "hex");
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

export async function setSession(userId: number) {
  (await cookies()).set(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_S,
  });
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Use in every admin page, layout and server action: proxy.ts is only the first gate. */
export async function requireAdmin() {
  const session = readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  const user = session && (await db.user.findUnique({ where: { id: session.uid }, select: { id: true, name: true, email: true, role: true } }));
  if (!user) redirect("/admin/login");
  return user;
}
