import mammoth from "mammoth";
import pdf from "pdf-parse";

import {
  FileParseError,
  normalizeText,
  parsePlainText,
} from "@/lib/file-parser";

export async function extractTextFromBuffer(
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  switch (mimeType) {
    case "text/plain":
    case "text/markdown":
      return parsePlainText(buffer);

    case "application/pdf": {
      const parsed = await pdf(buffer);
      if (!parsed.text?.trim()) {
        throw new FileParseError(
          "Impossibile estrarre testo dal PDF. Prova con un PDF basato su testo."
        );
      }
      return normalizeText(parsed.text);
    }

    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
      const result = await mammoth.extractRawText({ buffer });
      if (!result.value?.trim()) {
        throw new FileParseError("Il documento DOCX sembra vuoto.");
      }
      return normalizeText(result.value);
    }

    default:
      throw new FileParseError("Formato file non supportato.");
  }
}
