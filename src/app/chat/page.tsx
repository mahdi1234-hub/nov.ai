"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Image as ImageIcon,
  Video,
  File as FileIcon,
  X,
  Paperclip,
  Send,
  Download,
  Copy,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";

interface FileAttachment {
  id: string;
  name: string;
  type: string;
  mimeType: string;
  size: number;
  file: File;
  preview?: string;
  pageCount?: number;
  autoTitle?: string;
  autoDescription?: string;
  autoTags?: string[];
  analyzing?: boolean;
  textPreview?: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  files?: FileAttachment[];
  model?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} kB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function detectFileType(filename: string, mimeType: string): string {
  const ext = filename.toLowerCase().split(".").pop() || "";
  if (ext === "pdf" || mimeType === "application/pdf") return "pdf";
  if (
    ext === "docx" ||
    ext === "doc" ||
    mimeType.includes("wordprocessingml") ||
    mimeType === "application/msword"
  )
    return "docx";
  if (
    mimeType.startsWith("image/") ||
    ["png", "jpg", "jpeg", "gif", "webp"].includes(ext)
  )
    return "image";
  if (
    mimeType.startsWith("video/") ||
    ["mp4", "webm", "avi", "mov"].includes(ext)
  )
    return "video";
  return "unknown";
}

function getFileIcon(type: string) {
  switch (type) {
    case "pdf":
      return <FileText className="w-5 h-5 text-red-400" />;
    case "docx":
      return <FileText className="w-5 h-5 text-blue-400" />;
    case "image":
      return <ImageIcon className="w-5 h-5 text-green-400" />;
    case "video":
      return <Video className="w-5 h-5 text-purple-400" />;
    default:
      return <FileIcon className="w-5 h-5 text-white/40" />;
  }
}

function getFileTypeBadgeColor(type: string): string {
  switch (type) {
    case "pdf":
      return "bg-red-500/20 text-red-300 border-red-500/30";
    case "docx":
      return "bg-blue-500/20 text-blue-300 border-blue-500/30";
    case "image":
      return "bg-green-500/20 text-green-300 border-green-500/30";
    case "video":
      return "bg-purple-500/20 text-purple-300 border-purple-500/30";
    default:
      return "bg-white/10 text-white/50 border-white/20";
  }
}

function FileViewerModal({
  file,
  onClose,
}: {
  file: FileAttachment;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl max-h-[90vh] bg-[#1a1a1a] border border-white/10 rounded-lg overflow-hidden flex flex-col mx-4">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
          <div className="flex-1 min-w-0 mr-4">
            <h3 className="text-white text-sm font-medium truncate">
              {file.autoTitle || file.name}
            </h3>
            <span className="text-white/40 text-xs">
              {formatFileSize(file.size)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const url = URL.createObjectURL(file.file);
                const a = document.createElement("a");
                a.href = url;
                a.download = file.name;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="p-1.5 text-white/40 hover:text-white transition-colors"
              title="Download"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={() =>
                navigator.clipboard.writeText(
                  file.autoDescription || file.name
                )
              }
              className="p-1.5 text-white/40 hover:text-white transition-colors"
              title="Copy description"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-white/40 hover:text-white transition-colors"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-5">
          {file.type === "image" && file.preview ? (
            <div className="flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={file.preview}
                alt={file.name}
                className="max-w-full max-h-[50vh] object-contain rounded"
              />
            </div>
          ) : file.textPreview ? (
            <div className="bg-black/30 rounded-lg p-4 text-white/80 text-sm leading-relaxed whitespace-pre-wrap font-light max-h-[50vh] overflow-auto">
              {file.textPreview}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-white/30">
              <div className="w-16 h-16 mb-4 flex items-center justify-center">
                {getFileIcon(file.type)}
              </div>
              <p className="text-sm">Preview not available</p>
            </div>
          )}
        </div>

        {file.autoDescription && (
          <div className="px-5 py-3 border-t border-white/10">
            <p className="text-white/60 text-xs leading-relaxed">
              {file.autoDescription}
            </p>
          </div>
        )}

        {file.autoTags && file.autoTags.length > 0 && (
          <div className="px-5 py-3 border-t border-white/10">
            <div className="flex flex-wrap gap-2">
              {file.autoTags.map((tag, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-white/50 border border-white/15 px-2 py-1 rounded-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FileCard({
  file,
  onRemove,
  onView,
}: {
  file: FileAttachment;
  onRemove?: (id: string) => void;
  onView?: (file: FileAttachment) => void;
}) {
  if (file.analyzing) {
    return (
      <div className="bg-white/5 border border-white/10 rounded-lg p-3 min-w-[220px] max-w-[260px]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center animate-pulse">
            <Loader2 className="w-5 h-5 text-white/30 animate-spin" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white/60 text-xs truncate">{file.name}</p>
            <p className="text-white/30 text-[10px] mt-0.5">Analyzing...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="bg-white/5 border border-white/10 rounded-lg p-3 min-w-[220px] max-w-[280px] cursor-pointer hover:bg-white/[0.08] hover:border-white/15 transition-all duration-200 group relative"
      onClick={() => onView?.(file)}
    >
      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove(file.id);
          }}
          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/20"
        >
          <X className="w-3 h-3 text-white/60" />
        </button>
      )}

      {file.type === "image" && file.preview ? (
        <div className="w-full h-32 rounded overflow-hidden mb-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={file.preview}
            alt={file.name}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="w-full h-20 rounded bg-white/5 flex items-center justify-center mb-2">
          <div className="scale-150">{getFileIcon(file.type)}</div>
        </div>
      )}

      <h4 className="text-white/90 text-xs font-medium truncate mb-1">
        {file.autoTitle || file.name}
      </h4>

      {file.autoDescription && (
        <p className="text-white/40 text-[10px] leading-relaxed line-clamp-2 mb-2">
          {file.autoDescription}
        </p>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <span
          className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-sm border ${getFileTypeBadgeColor(file.type)}`}
        >
          {file.type}
        </span>
        <span className="text-white/30 text-[10px]">
          {formatFileSize(file.size)}
        </span>
        {file.pageCount && (
          <span className="text-white/30 text-[10px]">
            {file.pageCount} pages
          </span>
        )}
      </div>

      {file.autoTags && file.autoTags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {file.autoTags.slice(0, 3).map((tag, i) => (
            <span
              key={i}
              className="text-[9px] uppercase tracking-wider text-white/40 border border-white/10 px-1.5 py-0.5 rounded-sm"
            >
              {tag}
            </span>
          ))}
          {file.autoTags.length > 3 && (
            <span className="text-[9px] text-white/30">
              +{file.autoTags.length - 3}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function FileInlineBadge({ file }: { file: FileAttachment }) {
  return (
    <div className="inline-flex items-center gap-1.5 bg-white/5 border border-white/10 rounded px-2 py-1 text-[10px] text-white/50">
      {getFileIcon(file.type)}
      <span className="truncate max-w-[120px]">{file.name}</span>
    </div>
  );
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<FileAttachment[]>([]);
  const [viewingFile, setViewingFile] = useState<FileAttachment | null>(null);
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const filesScrollRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const analyzeFile = async (fileAttachment: FileAttachment) => {
    try {
      const formData = new FormData();
      formData.append("file", fileAttachment.file);

      const response = await fetch("/api/analyze-file", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) return;

      const data = await response.json();

      setPendingFiles((prev) =>
        prev.map((f) =>
          f.id === fileAttachment.id
            ? {
                ...f,
                analyzing: false,
                autoTitle: data.autoTitle || f.name,
                autoDescription: data.autoDescription || "",
                autoTags: data.autoTags || [],
                pageCount: data.pageCount,
                textPreview: data.textPreview || undefined,
              }
            : f
        )
      );
    } catch {
      setPendingFiles((prev) =>
        prev.map((f) =>
          f.id === fileAttachment.id ? { ...f, analyzing: false } : f
        )
      );
    }
  };

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(e.target.files || []);
      const newFiles: FileAttachment[] = selectedFiles.map((file) => {
        const fileType = detectFileType(file.name, file.type);
        const attachment: FileAttachment = {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          name: file.name,
          type: fileType,
          mimeType: file.type,
          size: file.size,
          file,
          analyzing: true,
        };

        if (fileType === "image") {
          attachment.preview = URL.createObjectURL(file);
        }

        return attachment;
      });

      setPendingFiles((prev) => [...prev, ...newFiles]);

      newFiles.forEach((f) => analyzeFile(f));

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    []
  );

  const removeFile = useCallback((id: string) => {
    setPendingFiles((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter((f) => f.id !== id);
    });
  }, []);

  const sendMessage = async () => {
    if ((!input.trim() && pendingFiles.length === 0) || isStreaming) return;

    const userFiles = pendingFiles.map((f) => ({ ...f }));
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      files: userFiles.length > 0 ? userFiles : undefined,
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setIsStreaming(true);

    pendingFiles.forEach((pf) => {
      if (pf.preview) URL.revokeObjectURL(pf.preview);
    });

    const hasFiles = userFiles.length > 0;

    if (hasFiles) {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
      };
      setMessages((prev) => [...prev, assistantMessage]);

      try {
        const formData = new FormData();
        formData.append("message", input.trim());
        formData.append("sessionId", sessionId);
        formData.append(
          "history",
          JSON.stringify(
            messages.map((m) => ({ role: m.role, content: m.content }))
          )
        );

        for (const pf of userFiles) {
          formData.append("files", pf.file);
        }

        const response = await fetch("/api/chat", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessage.id
              ? {
                  ...m,
                  content:
                    data.content || "I could not generate a response.",
                  model: data.model,
                }
              : m
          )
        );
      } catch (error) {
        console.error("Error:", error);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessage.id
              ? {
                  ...m,
                  content:
                    "I apologize, but I encountered an error processing your files. Please try again.",
                }
              : m
          )
        );
      } finally {
        setIsStreaming(false);
        setPendingFiles([]);
      }
    } else {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
      };
      setMessages((prev) => [...prev, assistantMessage]);
      setPendingFiles([]);

      try {
        const apiMessages = updatedMessages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: apiMessages }),
        });

        if (!response.ok) throw new Error("Failed to send message");

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        if (!reader) throw new Error("No response stream");

        let accumulatedContent = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6).trim();
              if (data === "[DONE]") break;

              try {
                const parsed = JSON.parse(data);
                const content =
                  parsed.choices?.[0]?.delta?.content ||
                  parsed.content ||
                  "";
                if (content) {
                  accumulatedContent += content;
                  const currentContent = accumulatedContent;
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantMessage.id
                        ? { ...m, content: currentContent }
                        : m
                    )
                  );
                }
              } catch {
                // skip malformed JSON chunks
              }
            }
          }
        }
      } catch (error) {
        console.error("Error:", error);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessage.id
              ? {
                  ...m,
                  content:
                    "I apologize, but I encountered an error. Please try again.",
                }
              : m
          )
        );
      } finally {
        setIsStreaming(false);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const scrollFiles = (direction: "left" | "right") => {
    if (filesScrollRef.current) {
      const amount = direction === "left" ? -240 : 240;
      filesScrollRef.current.scrollBy({ left: amount, behavior: "smooth" });
    }
  };

  return (
    <div className="relative w-full h-screen flex flex-col overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 z-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://hoirqrkdgbmvpwutwuwj.supabase.co/storage/v1/object/public/assets/assets/46011e44-1f9d-4c5e-b716-300b8ce1381e_3840w.jpg"
          alt="Background"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      </div>

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between px-6 md:px-12 py-5 border-b border-white/10">
        <button
          onClick={() => router.push("/")}
          className="flex items-center gap-2 text-white/60 hover:text-white transition-colors duration-300"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          <span className="text-[10px] uppercase tracking-widest font-medium">
            Back
          </span>
        </button>

        <div className="text-center">
          <h2
            className="text-white text-sm font-light tracking-widest uppercase"
            style={{
              fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif",
              letterSpacing: "0.2em",
            }}
          >
            NOVERA
          </h2>
          <p className="text-white/40 text-[10px] uppercase tracking-widest mt-1">
            AI Assistant
          </p>
        </div>

        <button
          onClick={() => setMessages([])}
          className="text-white/60 hover:text-white transition-colors duration-300"
        >
          <span className="text-[10px] uppercase tracking-widest font-medium">
            Clear
          </span>
        </button>
      </div>

      {/* Messages */}
      <div className="relative z-10 flex-1 overflow-y-auto chat-scroll px-4 md:px-8 py-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full min-h-[50vh] text-center">
              <div className="space-y-6">
                <h3
                  className="text-white/80 text-2xl md:text-3xl font-light"
                  style={{
                    fontFamily:
                      "var(--font-dm-sans), 'DM Sans', sans-serif",
                    letterSpacing: "-0.03em",
                  }}
                >
                  How may I assist you?
                </h3>
                <p className="text-white/40 text-sm font-light max-w-md">
                  Ask me anything or upload files. I can analyze PDFs, Word
                  documents, images, and videos.
                </p>
                <div className="flex flex-wrap justify-center gap-3 mt-8">
                  {[
                    "Analyze a document",
                    "Describe an image",
                    "Summarize a PDF",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => {
                        setInput(suggestion);
                        inputRef.current?.focus();
                      }}
                      className="text-[10px] uppercase tracking-widest text-white/40 border border-white/15 px-4 py-2 rounded-[2px] hover:text-white/80 hover:border-white/30 transition-all duration-300"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`message-in flex ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div className="max-w-[85%] md:max-w-[75%]">
                {/* File cards for user messages */}
                {message.role === "user" &&
                  message.files &&
                  message.files.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2 justify-end">
                      {message.files.map((file) => (
                        <FileCard
                          key={file.id}
                          file={file}
                          onView={setViewingFile}
                        />
                      ))}
                    </div>
                  )}

                {/* Message bubble */}
                {message.content && (
                  <div
                    className={`${
                      message.role === "user"
                        ? "bg-white/15 backdrop-blur-md border border-white/20 text-white"
                        : "bg-white/5 backdrop-blur-md border border-white/10 text-white/90"
                    } px-5 py-4 rounded-[2px]`}
                  >
                    {message.role === "assistant" && (
                      <span
                        className="block text-[9px] uppercase tracking-widest text-white/30 mb-2"
                        style={{ letterSpacing: "0.15em" }}
                      >
                        NOVERA
                      </span>
                    )}
                    <p className="text-sm font-light leading-relaxed whitespace-pre-wrap">
                      {message.content}
                    </p>
                    {message.model && message.role === "assistant" && (
                      <span className="block text-[9px] text-white/20 mt-2">
                        {message.model.split("/").pop()}
                      </span>
                    )}
                  </div>
                )}

                {/* Inline file badges when no text content */}
                {message.role === "user" &&
                  message.files &&
                  message.files.length > 0 &&
                  !message.content && (
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {message.files.map((file) => (
                        <FileInlineBadge key={file.id} file={file} />
                      ))}
                    </div>
                  )}
              </div>
            </div>
          ))}

          {/* Loading indicator */}
          {isStreaming &&
            messages.length > 0 &&
            !messages[messages.length - 1]?.content && (
              <div className="message-in flex justify-start">
                <div className="bg-white/5 backdrop-blur-md border border-white/10 px-5 py-4 rounded-[2px]">
                  <span
                    className="block text-[9px] uppercase tracking-widest text-white/30 mb-2"
                    style={{ letterSpacing: "0.15em" }}
                  >
                    NOVERA
                  </span>
                  <span className="inline-flex gap-1">
                    <span className="typing-dot w-1.5 h-1.5 bg-white/60 rounded-full inline-block" />
                    <span className="typing-dot w-1.5 h-1.5 bg-white/60 rounded-full inline-block" />
                    <span className="typing-dot w-1.5 h-1.5 bg-white/60 rounded-full inline-block" />
                  </span>
                </div>
              </div>
            )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Pending Files Preview */}
      {pendingFiles.length > 0 && (
        <div className="relative z-10 px-4 md:px-8 border-t border-white/10 bg-black/20 backdrop-blur-md">
          <div className="max-w-3xl mx-auto py-3 relative">
            {pendingFiles.length > 2 && (
              <>
                <button
                  onClick={() => scrollFiles("left")}
                  className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 text-white/60" />
                </button>
                <button
                  onClick={() => scrollFiles("right")}
                  className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
                >
                  <ChevronRight className="w-4 h-4 text-white/60" />
                </button>
              </>
            )}
            <div
              ref={filesScrollRef}
              className="flex gap-3 overflow-x-auto scrollbar-hide px-2"
              style={{ scrollbarWidth: "none" }}
            >
              {pendingFiles.map((file) => (
                <div key={file.id} className="flex-shrink-0">
                  <FileCard
                    file={file}
                    onRemove={removeFile}
                    onView={setViewingFile}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="relative z-10 px-4 md:px-8 py-4 border-t border-white/10">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end gap-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-[2px] px-5 py-3">
            {/* File upload button */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.gif,.webp,.mp4,.webm,.avi,.mov"
              className="hidden"
              onChange={handleFileSelect}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isStreaming}
              className="text-white/40 hover:text-white disabled:opacity-30 transition-all duration-300 pb-0.5"
              title="Upload files"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message or upload files..."
              rows={1}
              className="flex-1 bg-transparent text-white text-sm font-light placeholder-white/30 outline-none resize-none max-h-32"
              style={{ lineHeight: "1.6" }}
              disabled={isStreaming}
            />

            <button
              onClick={sendMessage}
              disabled={
                (!input.trim() && pendingFiles.length === 0) || isStreaming
              }
              className="text-white/40 hover:text-white disabled:opacity-30 transition-all duration-300 pb-0.5"
            >
              {isStreaming ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Action bar */}
          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isStreaming}
                className="text-[10px] uppercase tracking-widest text-white/30 hover:text-white/60 transition-colors disabled:opacity-30 flex items-center gap-1.5"
              >
                <Paperclip className="w-3 h-3" />
                Attach files
              </button>
              {pendingFiles.length > 0 && (
                <span className="text-[10px] text-white/20">
                  {pendingFiles.length} file
                  {pendingFiles.length > 1 ? "s" : ""} attached
                </span>
              )}
            </div>
            <p className="text-white/20 text-[10px] tracking-wider uppercase">
              Made With Love By Louati Mahdi
            </p>
          </div>
        </div>
      </div>

      {/* File Viewer Modal */}
      {viewingFile && (
        <FileViewerModal
          file={viewingFile}
          onClose={() => setViewingFile(null)}
        />
      )}
    </div>
  );
}
