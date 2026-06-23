import { APICallError } from "@ai-sdk/provider";
import { generateText, Output, type LanguageModel } from "ai";

import { ANALYSIS_SYSTEM_PROMPT } from "@/lib/prompts";
import {
  type AnalysisProvider,
  getAnalysisModel,
  getConfiguredProvider,
  getFallbackProvider,
  getOpenRouterModelIds,
  hasAnyProviderKey,
  providerLabel,
} from "@/lib/llm/providers";
import { logSecurityEvent } from "@/lib/security/logger";
import { parseAnalysisResult } from "@/lib/llm/normalize-analysis-result";
import {
  AnalysisResult,
  AnalysisResultSchema,
} from "@/lib/schemas/analysis-result";

const JSON_FALLBACK_PROMPT = `${ANALYSIS_SYSTEM_PROMPT}

Rispondi ESCLUSIVAMENTE con un oggetto JSON valido (nessun markdown, nessun testo extra) con questa struttura:
{
  "summary": "stringa max 100 parole",
  "mindmap": {
    "root": "titolo riunione",
    "children": [
      {
        "label": "tema principale",
        "children": [{ "label": "sotto-tema" }]
      }
    ]
  },
  "actions": [
    {
      "id": 1,
      "task": "descrizione task",
      "owner": null,
      "deadline": null,
      "priority": "media",
      "status": "todo"
    }
  ]
}`;

export class AnalysisError extends Error {
  constructor(
    message: string,
    public readonly code: "MISSING_API_KEY" | "PROVIDER_ERROR" | "VALIDATION_ERROR",
    public readonly canTryFallback = false
  ) {
    super(message);
    this.name = "AnalysisError";
  }
}

function extractJsonObject(text: string): unknown {
  const trimmed = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "");
  const match = trimmed.match(/\{[\s\S]*\}/);

  if (!match) {
    throw new AnalysisError(
      "Il modello non ha prodotto JSON valido.",
      "VALIDATION_ERROR"
    );
  }

  try {
    return JSON.parse(match[0]);
  } catch {
    throw new AnalysisError(
      "Il modello ha prodotto JSON malformato.",
      "VALIDATION_ERROR"
    );
  }
}

function getOpenRouterRetrySeconds(error: unknown): number | null {
  const apiError = getApiCallError(error);
  const body =
    typeof apiError?.responseBody === "string" ? apiError.responseBody : "";
  return body ? parseOpenRouterRetrySeconds(body) : null;
}

function getApiCallError(error: unknown): APICallError | null {
  let current: unknown = error;

  for (let depth = 0; depth < 4 && current; depth += 1) {
    if (APICallError.isInstance(current)) {
      return current;
    }

    if (current instanceof Error && "cause" in current) {
      current = current.cause;
      continue;
    }

    break;
  }

  return null;
}

function parseOpenRouterRetrySeconds(responseBody: string): number | null {
  try {
    const parsed = JSON.parse(responseBody) as {
      error?: { metadata?: { retry_after_seconds?: number } };
    };
    const seconds = parsed.error?.metadata?.retry_after_seconds;
    return typeof seconds === "number" ? Math.min(Math.ceil(seconds), 60) : null;
  } catch {
    return null;
  }
}

function isAuthOrNetworkBlock(error: unknown): boolean {
  const apiError = getApiCallError(error);
  return (
    apiError !== null &&
    (apiError.statusCode === 401 || apiError.statusCode === 403)
  );
}

function isOpenRouterUpstreamRateLimit(error: unknown): boolean {
  const apiError = getApiCallError(error);
  if (!apiError || apiError.statusCode !== 429) return false;

  const body =
    typeof apiError.responseBody === "string" ? apiError.responseBody : "";
  return body.includes("rate-limited upstream");
}

function toAnalysisError(
  error: unknown,
  provider: AnalysisProvider
): AnalysisError {
  if (error instanceof AnalysisError) {
    return error;
  }

  const apiError = getApiCallError(error);

  if (apiError) {
    logSecurityEvent(
      "analyze.provider_error",
      {
        provider,
        statusCode: apiError.statusCode,
        url: apiError.url,
        responseBody:
          typeof apiError.responseBody === "string"
            ? apiError.responseBody.slice(0, 500)
            : apiError.responseBody,
      },
      "error"
    );

    if (apiError.statusCode === 401) {
      return new AnalysisError(
        `Chiave API ${providerLabel(provider)} non valida. Rigenerala e aggiorna .env.`,
        "MISSING_API_KEY"
      );
    }

    if (apiError.statusCode === 403) {
      return new AnalysisError(
        provider === "groq"
          ? "Groq ha bloccato la tua rete. Disattiva la VPN oppure aggiungi OPENROUTER_API_KEY in .env (gratis su openrouter.ai/keys) e riavvia."
          : "OpenRouter ha rifiutato la richiesta. Verifica la chiave API.",
        "PROVIDER_ERROR",
        provider === "groq"
      );
    }

    if (apiError.statusCode === 429) {
      const body =
        typeof apiError.responseBody === "string" ? apiError.responseBody : "";
      const retrySeconds = body ? parseOpenRouterRetrySeconds(body) : null;

      if (provider === "openrouter" && body.includes("rate-limited upstream")) {
        return new AnalysisError(
          retrySeconds
            ? `Modello gratuito OpenRouter saturo. Riprova tra ~${retrySeconds} secondi.`
            : "Modello gratuito OpenRouter saturo. Riprova tra 30–60 secondi.",
          "PROVIDER_ERROR"
        );
      }

      return new AnalysisError(
        `Limite API ${providerLabel(provider)} raggiunto. Riprova tra qualche minuto.`,
        "PROVIDER_ERROR"
      );
    }
  }

  const message =
    error instanceof Error ? error.message : "Errore durante l'analisi.";

  if (message.includes("rate limit") || message.includes("429")) {
    return new AnalysisError(
      `Limite API ${providerLabel(provider)} raggiunto. Riprova tra qualche minuto.`,
      "PROVIDER_ERROR"
    );
  }

  return new AnalysisError(
    `Errore del provider ${providerLabel(provider)}. Riprova più tardi.`,
    "PROVIDER_ERROR"
  );
}

async function analyzeWithStructuredOutput(
  model: LanguageModel,
  text: string
): Promise<AnalysisResult> {
  const { output } = await generateText({
    model,
    output: Output.object({ schema: AnalysisResultSchema }),
    system: ANALYSIS_SYSTEM_PROMPT,
    prompt: text,
    maxRetries: 1,
  });

  if (!output) {
    throw new AnalysisError(
      "Il modello non ha prodotto un risultato valido.",
      "VALIDATION_ERROR"
    );
  }

  return output;
}

async function analyzeWithJsonFallback(
  model: LanguageModel,
  text: string
): Promise<AnalysisResult> {
  const { text: responseText } = await generateText({
    model,
    system: JSON_FALLBACK_PROMPT,
    prompt: text,
    maxRetries: 1,
  });

  const raw = extractJsonObject(responseText);
  const parsed = parseAnalysisResult(raw);

  if (!parsed.success) {
    logSecurityEvent(
      "analyze.validation_failed",
      {
        issues: parsed.error.issues.slice(0, 5).map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      "warn"
    );
    throw new AnalysisError(
      "Risposta AI non conforme allo schema richiesto.",
      "VALIDATION_ERROR"
    );
  }

  return parsed.data;
}

async function analyzeWithGroqModel(
  model: LanguageModel,
  text: string,
  provider: AnalysisProvider,
  openRouterModelId?: string
): Promise<AnalysisResult> {
  try {
    return await analyzeWithStructuredOutput(model, text);
  } catch (structuredError) {
    if (isAuthOrNetworkBlock(structuredError)) {
      throw toAnalysisError(structuredError, provider);
    }

    const apiError = getApiCallError(structuredError);
    logSecurityEvent(
      "analyze.structured_output_fallback",
      {
        provider,
        model: openRouterModelId,
        statusCode: apiError?.statusCode,
        reason:
          structuredError instanceof Error
            ? structuredError.message
            : "unknown",
      },
      "warn"
    );

    try {
      return await analyzeWithJsonFallback(model, text);
    } catch (fallbackError) {
      throw toAnalysisError(fallbackError, provider);
    }
  }
}

async function analyzeWithModel(
  provider: AnalysisProvider,
  text: string,
  openRouterModelId?: string
): Promise<AnalysisResult> {
  const model = getAnalysisModel(provider, openRouterModelId);

  // OpenRouter free: structured output fallisce spesso (400) — JSON diretto.
  if (provider === "openrouter") {
    try {
      return await analyzeWithJsonFallback(model, text);
    } catch (error) {
      if (isOpenRouterUpstreamRateLimit(error)) {
        throw error;
      }
      throw toAnalysisError(error, provider);
    }
  }

  try {
    return await analyzeWithGroqModel(model, text, provider, openRouterModelId);
  } catch (error) {
    throw toAnalysisError(error, provider);
  }
}

async function analyzeWithProvider(
  provider: AnalysisProvider,
  text: string
): Promise<AnalysisResult> {
  if (provider !== "openrouter") {
    return analyzeWithModel(provider, text);
  }

  const modelIds = getOpenRouterModelIds();
  let lastRateLimitError: unknown;
  let lastValidationError: AnalysisError | null = null;

  for (const modelId of modelIds) {
    try {
      return await analyzeWithModel(provider, text, modelId);
    } catch (error) {
      if (isOpenRouterUpstreamRateLimit(error)) {
        lastRateLimitError = error;
        logSecurityEvent(
          "analyze.openrouter_model_fallback",
          {
            from: modelId,
            reason: "upstream_rate_limit",
          },
          "warn"
        );
        continue;
      }

      if (
        error instanceof AnalysisError &&
        error.code === "VALIDATION_ERROR"
      ) {
        lastValidationError = error;
        logSecurityEvent(
          "analyze.openrouter_model_fallback",
          {
            from: modelId,
            reason: "validation_error",
          },
          "warn"
        );
        continue;
      }

      throw error;
    }
  }

  if (lastValidationError) {
    throw lastValidationError;
  }

  const retrySeconds = lastRateLimitError
    ? getOpenRouterRetrySeconds(lastRateLimitError)
    : null;

  if (retrySeconds) {
    throw new AnalysisError(
      `Tutti i modelli free OpenRouter sono saturi. Riprova tra ~${retrySeconds} secondi.`,
      "PROVIDER_ERROR"
    );
  }

  throw toAnalysisError(lastRateLimitError, provider);
}

export async function analyzeMeeting(text: string): Promise<AnalysisResult> {
  if (!hasAnyProviderKey()) {
    throw new AnalysisError(
      "Nessuna API key configurata. Aggiungi GROQ_API_KEY o OPENROUTER_API_KEY in .env.",
      "MISSING_API_KEY"
    );
  }

  const primary = getConfiguredProvider();

  try {
    return await analyzeWithProvider(primary, text);
  } catch (primaryError) {
    if (!(primaryError instanceof AnalysisError)) {
      throw toAnalysisError(primaryError, primary);
    }

    const fallback = getFallbackProvider(primary);
    const shouldFallback =
      fallback && primaryError.canTryFallback;

    if (!shouldFallback || !fallback) {
      throw primaryError;
    }

    logSecurityEvent(
      "analyze.provider_fallback",
      { from: primary, to: fallback },
      "warn"
    );

    return analyzeWithProvider(fallback, text);
  }
}
