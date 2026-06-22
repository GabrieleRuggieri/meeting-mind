import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import { getUser } from "@/lib/supabase/server";
import { isAllowedApiOrigin } from "@/lib/security/origin";
import {
  checkRateLimit,
  isRateLimitConfigured,
  rateLimitExceededMessage,
  rateLimitHeaders,
  type RateLimitResult,
} from "@/lib/security/rate-limit";

type ApiRouteKind = "analyze" | "parseFile";

interface GuardOptions {
  kind: ApiRouteKind;
}

export interface ApiGuardContext {
  user: User;
  rateLimit: RateLimitResult;
}

export class ApiGuardError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly headers?: HeadersInit
  ) {
    super(message);
    this.name = "ApiGuardError";
  }
}

export async function enforceApiGuard(
  request: Request,
  { kind }: GuardOptions
): Promise<ApiGuardContext> {
  if (request.method !== "POST") {
    throw new ApiGuardError("Metodo non consentito.", 405);
  }

  if (!isAllowedApiOrigin(request)) {
    throw new ApiGuardError("Richiesta non autorizzata.", 403);
  }

  const user = await getUser();
  if (!user) {
    throw new ApiGuardError("Accedi per continuare.", 401);
  }

  const rateLimit = await checkRateLimit(kind, user.id);

  if (!rateLimit.success) {
    if (!rateLimit.configured && process.env.NODE_ENV === "production") {
      throw new ApiGuardError(
        "Servizio temporaneamente non disponibile. Riprova più tardi.",
        503,
        rateLimitHeaders(rateLimit)
      );
    }

    throw new ApiGuardError(
      rateLimitExceededMessage(kind),
      429,
      {
        ...rateLimitHeaders(rateLimit),
        "Retry-After": String(
          Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000))
        ),
      }
    );
  }

  return { user, rateLimit };
}

export function jsonWithSecurityHeaders(
  body: unknown,
  init: ResponseInit = {}
): NextResponse {
  const headers = new Headers(init.headers);
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");

  return NextResponse.json(body, {
    ...init,
    headers,
  });
}

export function guardErrorResponse(error: unknown): NextResponse {
  if (error instanceof ApiGuardError) {
    return jsonWithSecurityHeaders(
      { error: error.message },
      { status: error.status, headers: error.headers }
    );
  }

  return jsonWithSecurityHeaders(
    { error: "Richiesta non valida." },
    { status: 400 }
  );
}

export function getSecurityStatus(): {
  rateLimitConfigured: boolean;
  analyzeDailyLimit: number;
  parseFileDailyLimit: number;
} {
  return {
    rateLimitConfigured: isRateLimitConfigured(),
    analyzeDailyLimit: 10,
    parseFileDailyLimit: 30,
  };
}
