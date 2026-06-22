import { NextResponse } from "next/server";

import {
  FileParseError,
  guessMimeFromName,
  parsePlainText,
} from "@/lib/file-parser";
import { extractTextFromBuffer } from "@/lib/file-parser-server";
import {
  ApiGuardError,
  enforceApiGuard,
  guardErrorResponse,
  jsonWithSecurityHeaders,
} from "@/lib/security/api-guard";
import { validateFileMagic } from "@/lib/security/file-validation";
import { logApiError } from "@/lib/security/logger";
import { rateLimitHeaders } from "@/lib/security/rate-limit";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/schemas/analysis-result";

export async function POST(request: Request) {
  try {
    const { rateLimit } = await enforceApiGuard(request, { kind: "parseFile" });

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonWithSecurityHeaders(
        { error: "Nessun file fornito." },
        { status: 400, headers: rateLimitHeaders(rateLimit) }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return jsonWithSecurityHeaders(
        {
          error: `File troppo grande. Dimensione massima: ${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB`,
        },
        { status: 400, headers: rateLimitHeaders(rateLimit) }
      );
    }

    const mimeType = file.type || guessMimeFromName(file.name);

    if (
      !ALLOWED_MIME_TYPES.includes(
        mimeType as (typeof ALLOWED_MIME_TYPES)[number]
      )
    ) {
      return jsonWithSecurityHeaders(
        { error: "Formato non supportato. Usa TXT, MD, PDF o DOCX." },
        { status: 400, headers: rateLimitHeaders(rateLimit) }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    validateFileMagic(buffer, mimeType);

    const text =
      mimeType === "text/plain" || mimeType === "text/markdown"
        ? parsePlainText(buffer)
        : await extractTextFromBuffer(buffer, mimeType);

    if (text.length < 20) {
      return jsonWithSecurityHeaders(
        { error: "Il file contiene troppo poco testo." },
        { status: 400, headers: rateLimitHeaders(rateLimit) }
      );
    }

    return jsonWithSecurityHeaders(
      { text },
      { headers: rateLimitHeaders(rateLimit) }
    );
  } catch (error) {
    if (error instanceof ApiGuardError) {
      return guardErrorResponse(error);
    }

    if (error instanceof FileParseError) {
      return jsonWithSecurityHeaders(
        { error: error.message },
        { status: 400 }
      );
    }

    logApiError("parse-file", error);
    return jsonWithSecurityHeaders(
      { error: "Errore durante la lettura del file." },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    { error: "Metodo non consentito." },
    { status: 405 }
  );
}
