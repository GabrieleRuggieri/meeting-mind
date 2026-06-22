import { validateMeetingText } from "@/lib/file-parser";
import { analyzeMeeting, AnalysisError } from "@/lib/llm/analyze-meeting";
import {
  ApiGuardError,
  enforceApiGuard,
  guardErrorResponse,
  jsonWithSecurityHeaders,
} from "@/lib/security/api-guard";
import { MAX_ANALYZE_BODY_BYTES } from "@/lib/security/constants";
import { assertContentLength } from "@/lib/security/file-validation";
import { logApiError } from "@/lib/security/logger";
import { rateLimitHeaders } from "@/lib/security/rate-limit";
import { AnalyzeRequestSchema } from "@/lib/schemas/analysis-result";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    assertContentLength(request, MAX_ANALYZE_BODY_BYTES);

    const { rateLimit } = await enforceApiGuard(request, { kind: "analyze" });

    const body = await request.json();
    const parsed = AnalyzeRequestSchema.safeParse(body);

    if (!parsed.success) {
      return jsonWithSecurityHeaders(
        { error: parsed.error.errors[0]?.message ?? "Input non valido." },
        { status: 400, headers: rateLimitHeaders(rateLimit) }
      );
    }

    const text = validateMeetingText(parsed.data.text);
    const result = await analyzeMeeting(text);

    return jsonWithSecurityHeaders(result, {
      headers: rateLimitHeaders(rateLimit),
    });
  } catch (error) {
    if (error instanceof ApiGuardError) {
      return guardErrorResponse(error);
    }

    if (error instanceof AnalysisError) {
      const status =
        error.code === "MISSING_API_KEY"
          ? 503
          : error.code === "VALIDATION_ERROR"
            ? 422
            : 502;

      return jsonWithSecurityHeaders(
        { error: error.message },
        { status }
      );
    }

    if (error instanceof Error && error.name === "FileParseError") {
      const status = error.message.includes("Payload") ? 413 : 400;
      return jsonWithSecurityHeaders(
        { error: error.message },
        { status }
      );
    }

    logApiError("analyze", error);
    return jsonWithSecurityHeaders(
      { error: "Errore interno durante l'analisi." },
      { status: 500 }
    );
  }
}

export async function GET() {
  return jsonWithSecurityHeaders(
    { error: "Metodo non consentito." },
    { status: 405 }
  );
}
