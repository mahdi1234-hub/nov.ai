export interface FileAttachment {
  id: string;
  name: string;
  type: FileType;
  mimeType: string;
  size: number;
  base64?: string;
  extractedText?: string;
  preview?: string;
  pageCount?: number;
  autoTitle?: string;
  autoDescription?: string;
  autoTags?: string[];
}

export type FileType = "pdf" | "docx" | "image" | "video" | "unknown";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  files?: FileAttachment[];
  timestamp: Date;
  model?: string;
}
