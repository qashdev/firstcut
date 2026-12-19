import "server-only";

export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MIN_TEXT_CHARS = 200; // fewer readable characters than this means a scan or an empty file

export type FileKind = "pdf" | "docx" | "txt";

export class ExtractError extends Error {}

/** Decides the file type from its first bytes, and checks it matches the extension. */
export function detectKind(fileName: string, bytes: Uint8Array): FileKind {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  const startsWith = (sig: number[]) => sig.every((b, i) => bytes[i] === b);

  if (startsWith([0x25, 0x50, 0x44, 0x46])) {
    if (ext !== "pdf") throw new ExtractError("This file is a PDF but its name does not end in .pdf. Rename it and try again.");
    return "pdf";
  }
  if (startsWith([0x50, 0x4b, 0x03, 0x04])) {
    if (ext !== "docx") throw new ExtractError("Only .docx Word files are supported. Save the file as .docx and try again.");
    return "docx";
  }
  if (ext === "txt") {
    // A text file should not contain zero bytes.
    if (bytes.subarray(0, 4096).includes(0)) throw new ExtractError("This .txt file does not contain plain text.");
    return "txt";
  }
  if (ext === "pdf" || ext === "docx") {
    throw new ExtractError(`This file's content doesn't match its .${ext} extension. It may be damaged or renamed. Export it again and retry.`);
  }
  if (ext === "doc") throw new ExtractError("Old .doc files are not supported. Save it as .docx or PDF and try again.");
  throw new ExtractError("Unsupported file. Upload a PDF, DOCX or TXT file.");
}

function tidy(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const TINY_FONT_SIZE = 4; // points; real resume text is usually 9 or more

export type Extracted = {
  text: string;
  tinyText: boolean; // PDF contains text in a font too small for a person to read
};

export async function extractText(fileName: string, bytes: Uint8Array): Promise<Extracted> {
  if (bytes.byteLength > MAX_FILE_BYTES) throw new ExtractError("This file is larger than 4 MB. Upload a smaller version.");
  if (bytes.byteLength === 0) throw new ExtractError("This file is empty.");

  const kind = detectKind(fileName, bytes);
  let text = "";
  let tinyText = false;

  try {
    if (kind === "pdf") {
      const { extractText: pdfText, extractTextItems, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(new Uint8Array(bytes));
      const result = await pdfText(pdf, { mergePages: true });
      text = result.text;
      // Count characters written in a tiny font: a common trick to hide text from people.
      const { items } = await extractTextItems(pdf);
      const tinyChars = items
        .flat()
        .filter((item) => item.fontSize > 0 && item.fontSize < TINY_FONT_SIZE)
        .reduce((sum, item) => sum + item.str.replace(/\s/g, "").length, 0);
      tinyText = tinyChars >= 20;
    } else if (kind === "docx") {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
      text = result.value;
    } else {
      text = new TextDecoder("utf-8").decode(bytes);
    }
  } catch {
    throw new ExtractError("We could not read this file. It may be damaged or password protected. Try exporting it again.");
  }

  text = tidy(text);
  const readable = text.replace(/\s/g, "").length;
  if (readable < MIN_TEXT_CHARS) {
    if (kind === "pdf") throw new ExtractError("This looks like a scanned image. Please upload a text version.");
    throw new ExtractError("This file has almost no text. Check it is the right file.");
  }
  return { text, tinyText };
}
