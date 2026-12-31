import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { BlobPreconditionFailedError, del, get, put } from "@vercel/blob";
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

const USER_PATH = "account.json";
const SECRET_PATH = "session-secret.json";
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

/** Reads straight from origin: a cached account would keep old passwords working. */
async function read<T>(path: string): Promise<{ data: T; etag: string } | null> {
  const result = await get(path, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200) return null;
  const data = (await new Response(result.stream).json()) as T;
  return { data, etag: result.blob.etag };
}

/** Without options this only creates. `ifMatch` replaces that exact version only. */
async function write(path: string, data: unknown, options: { allowOverwrite?: boolean; ifMatch?: string } = {}) {
  await put(path, JSON.stringify(data), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    ...options,
  });
}

/** Returns the stored value, creating it first if it doesn't exist yet. */
async function readOrCreate<T>(path: string, initial: () => Promise<T>): Promise<T> {
  const existing = await read<T>(path);
  if (existing) return existing.data;

  let failure: unknown;
  try {
    await write(path, await initial());
  } catch (error) {
    failure = error; // usually a concurrent request created it first
  }
  const created = await read<T>(path);
  if (!created) throw failure ?? new Error(`Could not initialise ${path}`);
  return created.data;
}

/** Returns the single account, creating the default one on first use. */
export function getUser(): Promise<User> {
  return readOrCreate<User>(USER_PATH, async () => ({
    username: DEFAULT_USERNAME,
    passwordHash: await bcrypt.hash(DEFAULT_PASSWORD, 10),
    version: 1,
    mustChangePassword: true,
  }));
}

export async function saveUser(user: User) {
  await write(USER_PATH, user, { allowOverwrite: true });
}

/** Cookie signing key: SESSION_SECRET if set, otherwise a random one kept in the private store. */
export async function getSessionSecret(): Promise<string> {
  const configured = process.env.SESSION_SECRET;
  if (configured) {
    if (configured.length < 32) throw new Error("SESSION_SECRET is too short");
    return configured;
  }
  const { value } = await readOrCreate(SECRET_PATH, async () => ({ value: randomBytes(32).toString("base64") }));
  return value;
}

const OVERRIDES_PATH = "overrides.json";

/** Manual corrections, keyed by repo id. They only affect this site. */
export type Overrides = Record<string, { name?: string; url?: string }>;

export async function getOverrides(): Promise<Overrides> {
  return (await read<Overrides>(OVERRIDES_PATH))?.data ?? {};
}

/** Replaces one repo's override (null removes it) without losing parallel edits to others. */
export async function setOverride(id: number, value: Overrides[string] | null) {
  for (let retry = 0; ; retry++) {
    const current = await read<Overrides>(OVERRIDES_PATH);
    const next = { ...current?.data };
    if (value) next[id] = value;
    else delete next[id];
    try {
      await write(OVERRIDES_PATH, next, current ? { allowOverwrite: true, ifMatch: current.etag } : {});
      return;
    } catch (error) {
      if (retry === 3) throw error;
    }
  }
}

const attemptsPath = (client: string) => `attempts/${createHash("sha256").update(client).digest("hex")}.json`;

/**
 * Counts an attempt and reports whether this client is still under the limit.
 * Conditional writes stop parallel requests from sharing a count; if the count
 * can't be recorded, the attempt is refused.
 */
export async function takeAttempt(client: string): Promise<boolean> {
  const path = attemptsPath(client);
  for (let retry = 0; retry < 4; retry++) {
    const current = await read<{ count: number; resetAt: number }>(path);
    const active = current && current.data.resetAt > Date.now() ? current.data : null;
    if (active && active.count >= MAX_ATTEMPTS) return false;

    const next = active ? { ...active, count: active.count + 1 } : { count: 1, resetAt: Date.now() + WINDOW_MS };
    try {
      await write(path, next, current ? { allowOverwrite: true, ifMatch: current.etag } : {});
      return true;
    } catch (error) {
      // Lost a race: read again. Creating over an existing blob has no dedicated error type.
      if (current && !(error instanceof BlobPreconditionFailedError)) throw error;
      if (!current && retry === 3) throw error;
    }
  }
  return false;
}

export async function clearAttempts(client: string) {
  await del(attemptsPath(client));
}
