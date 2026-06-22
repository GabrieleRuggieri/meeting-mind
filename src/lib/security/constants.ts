/**
 * Rate limits per client (IP) — no auth required.
 * Only /api/analyze consumes Groq quota; parse-file has a separate higher cap.
 */
export const RATE_LIMIT_ANALYZE_PER_DAY = 10;
export const RATE_LIMIT_PARSE_FILE_PER_DAY = 30;

/** Max JSON body size for /api/analyze (~100k chars text + overhead) */
export const MAX_ANALYZE_BODY_BYTES = 512 * 1024;

/** Rolling window for daily caps */
export const RATE_LIMIT_WINDOW = "24 h" as const;

export const RATE_LIMIT_PREFIX = {
  analyze: "rl:analyze",
  parseFile: "rl:parse",
} as const;
