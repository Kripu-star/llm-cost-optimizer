import { createHmac } from "node:crypto";

/**
 * The caller's IP. On Vercel, x-forwarded-for is set by the platform and its
 * FIRST entry is the client; later entries are proxies. Locally there is no
 * such header, so everyone shares one bucket, which is fine for development.
 */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || headers.get("x-real-ip") || "unknown";
}

/**
 * We never store raw IPs. A plain SHA-256 of an IPv4 address can be reversed
 * by hashing all ~4 billion addresses, so we use an HMAC with a server secret.
 */
export function hashIp(ip: string, secret: string): string {
  return createHmac("sha256", secret).update(ip).digest("hex").slice(0, 32);
}
