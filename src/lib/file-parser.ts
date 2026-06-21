export class FileParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FileParseError";
  }
}

export function normalizeText(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function validateMeetingText(text: string): string {
  const normalized = normalizeText(text);
  if (normalized.length < 20) {
    throw new FileParseError(
      "Il testo è troppo corto. Incolla almeno 20 caratteri di contenuto."
    );
  }
  if (normalized.length > 100_000) {
    throw new FileParseError(
      "Il testo supera il limite di 100.000 caratteri."
    );
  }
  return normalized;
}

export function guessMimeFromName(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "txt":
      return "text/plain";
    case "md":
      return "text/markdown";
    case "pdf":
      return "application/pdf";
    case "docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    default:
      return "";
  }
}

export function parsePlainText(buffer: Buffer): string {
  return normalizeText(buffer.toString("utf-8"));
}
