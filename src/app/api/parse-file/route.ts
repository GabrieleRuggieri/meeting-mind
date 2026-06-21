import { NextResponse } from "next/server";

import {
  FileParseError,
  guessMimeFromName,
  parsePlainText,
} from "@/lib/file-parser";
import { extractTextFromBuffer } from "@/lib/file-parser-server";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/schemas/analysis-result";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Nessun file fornito." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          error: `File troppo grande. Dimensione massima: ${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB`,
        },
        { status: 400 }
      );
    }

    const mimeType = file.type || guessMimeFromName(file.name);

    if (
      !ALLOWED_MIME_TYPES.includes(
        mimeType as (typeof ALLOWED_MIME_TYPES)[number]
      )
    ) {
      return NextResponse.json(
        { error: "Formato non supportato. Usa TXT, MD, PDF o DOCX." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const text =
      mimeType === "text/plain" || mimeType === "text/markdown"
        ? parsePlainText(buffer)
        : await extractTextFromBuffer(buffer, mimeType);

    if (text.length < 20) {
      return NextResponse.json(
        { error: "Il file contiene troppo poco testo." },
        { status: 400 }
      );
    }

    return NextResponse.json({ text });
  } catch (error) {
    if (error instanceof FileParseError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("parse-file.error", { error });
    return NextResponse.json(
      { error: "Errore durante la lettura del file." },
      { status: 500 }
    );
  }
}
