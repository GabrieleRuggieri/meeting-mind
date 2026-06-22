import { logSecurityEvent } from "@/lib/security/logger";

function collectAllowedHosts(): Set<string> {
  const hosts = new Set<string>(["localhost:3000", "127.0.0.1:3000"]);

  if (process.env.VERCEL_URL) {
    hosts.add(process.env.VERCEL_URL);
  }

  if (process.env.NEXT_PUBLIC_APP_URL) {
    try {
      hosts.add(new URL(process.env.NEXT_PUBLIC_APP_URL).host);
    } catch {
      // ignore invalid URL
    }
  }

  return hosts;
}

function hostFromUrl(value: string): string | null {
  try {
    return new URL(value).host;
  } catch {
    return null;
  }
}

/**
 * Blocks cross-site API abuse (curl from other domains, embedded forms).
 * Browsers send Origin on cross-origin POST; same-origin may omit it — then Referer is checked.
 */
export function isAllowedApiOrigin(request: Request): boolean {
  if (process.env.NODE_ENV === "development") {
    return true;
  }

  const allowedHosts = collectAllowedHosts();
  const requestHost = request.headers.get("host");

  const origin = request.headers.get("origin");
  if (origin) {
    const originHost = hostFromUrl(origin);
    if (originHost && allowedHosts.has(originHost)) {
      return true;
    }
    logSecurityEvent("api.origin_rejected", { originHost, requestHost });
    return false;
  }

  const referer = request.headers.get("referer");
  if (referer) {
    const refererHost = hostFromUrl(referer);
    if (refererHost && allowedHosts.has(refererHost)) {
      return true;
    }
    logSecurityEvent("api.referer_rejected", { refererHost, requestHost });
    return false;
  }

  // No Origin/Referer — likely direct API call (script, bot)
  logSecurityEvent("api.missing_origin", { requestHost });
  return false;
}
