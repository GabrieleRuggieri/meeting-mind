import { createHash } from "crypto";

const IP_V4_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

const IP_V6_REGEX =
  /^(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/;

function isValidIp(ip: string): boolean {
  return IP_V4_REGEX.test(ip) || IP_V6_REGEX.test(ip);
}

/**
 * Extract client IP from Vercel/proxy headers.
 * Uses the left-most address in x-forwarded-for (original client).
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const candidate = forwarded.split(",")[0]?.trim();
    if (candidate && isValidIp(candidate)) {
      return candidate;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp && isValidIp(realIp)) {
    return realIp;
  }

  return "unknown";
}

/** Stable daily bucket key — avoids storing raw IPs in Redis keys if preferred */
export function getRateLimitIdentifier(request: Request): string {
  const ip = getClientIp(request);
  if (ip === "unknown") {
    const userAgent = request.headers.get("user-agent") ?? "no-ua";
    return `anon:${createHash("sha256").update(userAgent).digest("hex").slice(0, 16)}`;
  }
  return `ip:${ip}`;
}
