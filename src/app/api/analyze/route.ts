import { NextResponse } from "next/server";

import { validateMeetingText } from "@/lib/file-parser";
import { analyzeMeeting, AnalysisError } from "@/lib/llm/analyze-meeting";
import { AnalyzeRequestSchema } from "@/lib/schemas/analysis-result";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = AnalyzeRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Input non valido." },
        { status: 400 }
      );
    }

    const text = validateMeetingText(parsed.data.text);
    const result = await analyzeMeeting(text);

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AnalysisError) {
      const status =
        error.code === "MISSING_API_KEY"
          ? 503
          : error.code === "VALIDATION_ERROR"
            ? 422
            : 502;

      return NextResponse.json({ error: error.message }, { status });
    }

    if (error instanceof Error && error.name === "FileParseError") {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("analyze.error", { error });
    return NextResponse.json(
      { error: "Errore interno durante l'analisi." },
      { status: 500 }
    );
  }
}
