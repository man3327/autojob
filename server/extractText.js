import { extractText } from "unpdf";

const MAX_TEXT = 20000;

export async function extractTextFromPdf(buffer) {
  const signature = buffer.subarray(0, 5).toString("utf8");
  if (!signature.startsWith("%PDF")) {
    const error = new Error("Upload a PDF resume.");
    error.code = "INVALID_FILE";
    throw error;
  }

  let text = "";
  try {
    const result = await extractText(new Uint8Array(buffer), { mergePages: true });
    text = Array.isArray(result.text) ? result.text.join("\n") : String(result.text || "");
  } catch {
    const error = new Error(
      "Could not read this PDF. Export a text-based PDF from Word or Google Docs and try again."
    );
    error.code = "UNREADABLE_PDF";
    throw error;
  }

  text = text.replace(/\u0000/g, "").trim().slice(0, MAX_TEXT);

  if (text.length < 40) {
    const error = new Error(
      "This PDF has almost no selectable text. Scanned images are not supported. Export a text PDF and try again."
    );
    error.code = "NO_TEXT";
    throw error;
  }

  return text;
}
