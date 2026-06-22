type LogLevel = "info" | "warn" | "error";

interface SecurityLogPayload {
  level: LogLevel;
  event: string;
  timestamp: string;
  [key: string]: unknown;
}

/** Structured logs without meeting content or secrets */
export function logSecurityEvent(
  event: string,
  meta: Record<string, unknown> = {},
  level: LogLevel = "warn"
): void {
  const payload: SecurityLogPayload = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...meta,
  };

  const line = JSON.stringify(payload);

  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export function logApiError(
  route: string,
  error: unknown,
  meta: Record<string, unknown> = {}
): void {
  const message = error instanceof Error ? error.message : "Unknown error";
  logSecurityEvent(
    `${route}.error`,
    { ...meta, errorMessage: message },
    "error"
  );
}
