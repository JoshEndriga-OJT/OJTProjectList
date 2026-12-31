import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify, SignJWT } from "jose";
import { getUser, type User } from "./store";

const COOKIE = "session";
const MAX_AGE = 60 * 60 * 24 * 7;

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET is missing or too short");
  return new TextEncoder().encode(value);
}

export async function createSession(user: User) {
  const token = await new SignJWT({ v: user.version })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function getSessionUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  const key = secret();
  let version: unknown;
  try {
    ({ payload: { v: version } } = await jwtVerify(token, key, { algorithms: ["HS256"] }));
  } catch {
    return null; // expired or tampered: treat as signed out
  }
  const user = await getUser();
  return user.version === version ? user : null;
}

export async function requireUser(): Promise<User> {
  return (await getSessionUser()) ?? redirect("/login");
}

export async function clientId() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}
