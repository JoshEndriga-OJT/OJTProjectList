import "server-only";
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

export type Status = "live" | "protected" | "down";

const TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { status: Status; expires: number }>();

// URLs are user-editable, so the server must never be pointed at internal hosts.
const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.168.0.0", 16], ["224.0.0.0", 3],
] as const) blocked.addSubnet(net, prefix, "ipv4");
for (const [net, prefix] of [["::", 127], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]] as const) {
  blocked.addSubnet(net, prefix, "ipv6");
}

async function isPublicHost(hostname: string) {
  const host = hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true });
  return addresses.every((a) => !blocked.check(a.address, a.family === 6 ? "ipv6" : "ipv4"));
}

async function probe(url: string): Promise<Status> {
  try {
    if (!(await isPublicHost(new URL(url).hostname))) return "down";
    // Redirects are not followed: a redirect already proves something is serving.
    const res = await fetch(url, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(5000) });
    await res.body?.cancel();
    if (res.status === 401 || res.status === 403) return "protected";
    return res.status < 400 ? "live" : "down";
  } catch (error) {
    console.warn("ping failed", url, error instanceof Error ? error.message : error);
    return "down";
  }
}

export async function ping(url: string): Promise<Status> {
  const hit = cache.get(url);
  if (hit && hit.expires > Date.now()) return hit.status;
  const status = await probe(url);
  cache.set(url, { status, expires: Date.now() + TTL_MS });
  return status;
}
