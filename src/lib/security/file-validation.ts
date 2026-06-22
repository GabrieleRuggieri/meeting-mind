import { FileParseError } from "@/lib/file-parser";

const PDF_MAGIC = "%PDF";
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04] as const;

/** Validate file content matches declared MIME — prevents extension spoofing */
export function validateFileMagic(buffer: Buffer, mimeType: string): void {
  if (buffer.length === 0) {
    throw new FileParseError("File vuoto.");
  }

  switch (mimeType) {
    case "application/pdf": {
      const header = buffer.subarray(0, 4).toString("ascii");
      if (!header.startsWith(PDF_MAGIC)) {
        throw new FileParseError("Il file non è un PDF valido.");
      }
      break;
    }

    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
      const isZip = ZIP_MAGIC.every((byte, index) => buffer[index] === byte);
      if (!isZip) {
        throw new FileParseError("Il file non è un DOCX valido.");
      }
      break;
    }

    case "text/plain":
    case "text/markdown": {
      if (buffer.includes(0x00)) {
        throw new FileParseError("Il file di testo contiene dati binari non validi.");
      }
      break;
    }

    default:
      throw new FileParseError("Formato file non supportato.");
  }
}

export function assertContentLength(
  request: Request,
  maxBytes: number
): void {
  const header = request.headers.get("content-length");
  if (!header) {
    return;
  }

  const size = Number.parseInt(header, 10);
  if (Number.isNaN(size) || size > maxBytes) {
    throw new FileParseError("Payload troppo grande.");
  }
}
