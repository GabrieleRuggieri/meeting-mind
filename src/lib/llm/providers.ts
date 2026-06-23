import { createGroq } from "@ai-sdk/groq";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

export type AnalysisProvider = "groq" | "openrouter";

export const GROQ_MODEL = "llama-3.3-70b-versatile";

/**
 * Modelli free OpenRouter in ordine di velocità/affidabilità.
 * openrouter/free è in coda: auto-routing imprevedibile e spesso saturo (429).
 */
export const OPENROUTER_MODEL_DEFAULT =
  "nvidia/nemotron-3-nano-30b-a3b:free";

export const OPENROUTER_MODEL_FALLBACKS = [
  "google/gemma-4-31b-it:free",
  "meta-llama/llama-3.3-70b-instruct:free",
  "openrouter/free",
] as const;

export function getOpenRouterModelIds(): string[] {
  const preferred = trimEnv("OPENROUTER_MODEL");
  if (preferred) return [preferred, ...OPENROUTER_MODEL_FALLBACKS.filter((m) => m !== preferred)];
  return [OPENROUTER_MODEL_DEFAULT, ...OPENROUTER_MODEL_FALLBACKS];
}

function trimEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value || undefined;
}

export function getConfiguredProvider(): AnalysisProvider {
  const preferred = trimEnv("AI_PROVIDER")?.toLowerCase();
  if (preferred === "openrouter" && trimEnv("OPENROUTER_API_KEY")) {
    return "openrouter";
  }
  if (preferred === "groq" && trimEnv("GROQ_API_KEY")) {
    return "groq";
  }
  if (trimEnv("GROQ_API_KEY")) return "groq";
  if (trimEnv("OPENROUTER_API_KEY")) return "openrouter";
  return "groq";
}

export function getFallbackProvider(
  primary: AnalysisProvider
): AnalysisProvider | null {
  if (primary === "groq" && trimEnv("OPENROUTER_API_KEY")) {
    return "openrouter";
  }
  if (primary === "openrouter" && trimEnv("GROQ_API_KEY")) {
    return "groq";
  }
  return null;
}

export function hasAnyProviderKey(): boolean {
  return Boolean(trimEnv("GROQ_API_KEY") || trimEnv("OPENROUTER_API_KEY"));
}

export function getAnalysisModel(
  provider: AnalysisProvider,
  openRouterModelId?: string
): LanguageModel {
  if (provider === "openrouter") {
    const apiKey = trimEnv("OPENROUTER_API_KEY");
    if (!apiKey) {
      throw new Error("OPENROUTER_API_KEY non configurata.");
    }

    const openrouter = createOpenAI({
      apiKey,
      baseURL: "https://openrouter.ai/api/v1",
      headers: {
        "HTTP-Referer":
          trimEnv("NEXT_PUBLIC_APP_URL") ?? "http://localhost:3000",
        "X-Title": "MeetingMind",
      },
    });

    const modelId = openRouterModelId ?? getOpenRouterModelIds()[0];
    return openrouter(modelId);
  }

  const apiKey = trimEnv("GROQ_API_KEY");
  if (!apiKey) {
    throw new Error("GROQ_API_KEY non configurata.");
  }

  const groq = createGroq({ apiKey });
  return groq(GROQ_MODEL);
}

export function providerLabel(provider: AnalysisProvider): string {
  return provider === "openrouter" ? "OpenRouter" : "Groq";
}
