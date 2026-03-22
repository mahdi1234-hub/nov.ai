import mammoth from "mammoth";

export type FileType = "pdf" | "docx" | "image" | "video" | "unknown";

export function detectFileType(filename: string, mimeType: string): FileType {
  const ext = filename.toLowerCase().split(".").pop() || "";

  if (ext === "pdf" || mimeType === "application/pdf") return "pdf";
  if (
    ext === "docx" ||
    mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  )
    return "docx";
  if (ext === "doc" || mimeType === "application/msword") return "docx";
  if (
    mimeType.startsWith("image/") ||
    ["png", "jpg", "jpeg", "gif", "webp", "bmp"].includes(ext)
  )
    return "image";
  if (
    mimeType.startsWith("video/") ||
    ["mp4", "webm", "avi", "mov", "mkv"].includes(ext)
  )
    return "video";

  return "unknown";
}

export async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require("pdf-parse");
  const data = await pdfParse(buffer);
  return data.text;
}

export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export async function extractTextFromFile(
  buffer: Buffer,
  fileType: FileType
): Promise<string | null> {
  switch (fileType) {
    case "pdf":
      return extractTextFromPDF(buffer);
    case "docx":
      return extractTextFromDocx(buffer);
    case "image":
    case "video":
      return null;
    default:
      return null;
  }
}

export async function getPDFPageCount(buffer: Buffer): Promise<number> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require("pdf-parse");
  const data = await pdfParse(buffer);
  return data.numpages || 0;
}

export function bufferToBase64DataUrl(
  buffer: Buffer,
  mimeType: string
): string {
  const base64 = buffer.toString("base64");
  return `data:${mimeType};base64,${base64}`;
}
