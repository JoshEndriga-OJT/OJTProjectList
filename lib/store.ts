import "server-only";
import { randomBytes } from "node:crypto";
import { Redis } from "@upstash/redis";
import bcrypt from "bcryptjs";

export type User = {
  username: string;
  passwordHash: string;
  /** Bumped on every credential change so older sessions stop working. */
  version: number;
  mustChangePassword: boolean;
};

export const DEFAULT_USERNAME = "admin";
export const DEFAULT_PASSWORD = "123456";

const USER_KEY = "ojt:user";
const MAX_ATTEMPTS = 8;
const WINDOW_SECONDS = 15 * 60;

function redis() {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("Redis is not configured");
  return new Redis({ url, token });
}

/** Returns the single account, creating the default one on first use. */
export async function getUser(): Promise<User> {
  const db = redis();
  const existing = await db.get<User>(USER_KEY);
  if (existing) return existing;

  const initial: User = {
    username: DEFAULT_USERNAME,
    passwordHash: await bcrypt.hash(DEFAULT_PASSWORD, 10),
    version: 1,
    mustChangePassword: true,
  };
  // NX: never overwrite an account created by a concurrent request.
  await db.set(USER_KEY, initial, { nx: true });
  const user = await db.get<User>(USER_KEY);
  if (!user) throw new Error("Could not initialise the account");
  return user;
}

/** Cookie signing key: SESSION_SECRET if set, otherwise a random one kept in Redis. */
export async function getSessionSecret(): Promise<string> {
  const configured = process.env.SESSION_SECRET;
  if (configured) {
    if (configured.length < 32) throw new Error("SESSION_SECRET is too short");
    return configured;
  }
  const db = redis();
  const key = "ojt:session-secret";
  await db.set(key, randomBytes(32).toString("base64"), { nx: true });
  const value = await db.get<string>(key);
  if (!value) throw new Error("Could not initialise the session secret");
  return value;
}

export async function saveUser(user: User) {
  await redis().set(USER_KEY, user);
}

/** Counts an attempt and reports whether this client is still under the limit. */
export async function takeAttempt(client: string): Promise<boolean> {
  const db = redis();
  const key = `ojt:attempts:${client}`;
  await db.set(key, 0, { nx: true, ex: WINDOW_SECONDS });
  return (await db.incr(key)) <= MAX_ATTEMPTS;
}

export async function clearAttempts(client: string) {
  await redis().del(`ojt:attempts:${client}`);
}
