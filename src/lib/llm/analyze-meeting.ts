import { createGroq } from "@ai-sdk/groq";
import { generateText, Output } from "ai";

import { ANALYSIS_SYSTEM_PROMPT, GROQ_MODEL } from "@/lib/prompts";
import {
  AnalysisResult,
  AnalysisResultSchema,
} from "@/lib/schemas/analysis-result";

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
});

export class AnalysisError extends Error {
  constructor(
    message: string,
    public readonly code: "MISSING_API_KEY" | "PROVIDER_ERROR" | "VALIDATION_ERROR"
  ) {
    super(message);
    this.name = "AnalysisError";
  }
}

export async function analyzeMeeting(text: string): Promise<AnalysisResult> {
  if (!process.env.GROQ_API_KEY) {
    throw new AnalysisError(
      "GROQ_API_KEY non configurata. Aggiungila al file .env.local.",
      "MISSING_API_KEY"
    );
  }

  try {
    const { output } = await generateText({
      model: groq(GROQ_MODEL),
      output: Output.object({ schema: AnalysisResultSchema }),
      system: ANALYSIS_SYSTEM_PROMPT,
      prompt: text,
      maxRetries: 2,
    });

    if (!output) {
      throw new AnalysisError(
        "Il modello non ha prodotto un risultato valido.",
        "VALIDATION_ERROR"
      );
    }

    return output;
  } catch (error) {
    if (error instanceof AnalysisError) {
      throw error;
    }

    const message =
      error instanceof Error ? error.message : "Errore durante l'analisi.";

    if (message.includes("rate limit") || message.includes("429")) {
      throw new AnalysisError(
        "Limite API raggiunto. Riprova tra qualche minuto.",
        "PROVIDER_ERROR"
      );
    }

    throw new AnalysisError(message, "PROVIDER_ERROR");
  }
}
