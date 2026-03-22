import { NextRequest, NextResponse } from "next/server";
import { getGroqClient, MODELS } from "@/lib/groq";
import {
  detectFileType,
  extractTextFromFile,
  getPDFPageCount,
} from "@/lib/file-parser";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileType = detectFileType(file.name, file.type);

    let extractedText: string | null = null;
    let pageCount: number | undefined;

    // Extract text from text-based files
    if (fileType === "pdf" || fileType === "docx") {
      extractedText = await extractTextFromFile(buffer, fileType);
    }

    // Get page count for PDFs
    if (fileType === "pdf") {
      try {
        pageCount = await getPDFPageCount(buffer);
      } catch {
        pageCount = undefined;
      }
    }

    // Generate auto-title, auto-description, and auto-tags using AI
    const groq = getGroqClient();
    let autoTitle = file.name;
    let autoDescription = "";
    let autoTags: string[] = [];

    const contentForAnalysis =
      extractedText?.substring(0, 3000) ||
      `File: ${file.name}, Type: ${fileType}, Size: ${file.size} bytes`;

    if (fileType === "image") {
      // Use vision model for images
      const base64 = buffer.toString("base64");
      try {
        const completion = await groq.chat.completions.create({
          model: MODELS.vision,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Analyze this image and respond with ONLY valid JSON (no markdown, no code blocks). Use this exact format:
{"title": "descriptive title", "description": "one sentence description", "tags": ["tag1", "tag2", "tag3"]}`,
                },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${file.type};base64,${base64}`,
                  },
                },
              ],
            },
          ],
          temperature: 0.3,
          max_tokens: 300,
        });

        const responseText = completion.choices[0]?.message?.content || "";
        try {
          const jsonMatch = responseText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            autoTitle = parsed.title || file.name;
            autoDescription = parsed.description || "";
            autoTags = parsed.tags || [];
          }
        } catch {
          autoDescription = responseText.substring(0, 200);
        }
      } catch {
        autoDescription = `Image file: ${file.name}`;
      }
    } else if (extractedText) {
      // Use text model for documents
      try {
        const completion = await groq.chat.completions.create({
          model: MODELS.text,
          messages: [
            {
              role: "system",
              content:
                "You are a document analyzer. Respond with ONLY valid JSON, no markdown, no code blocks.",
            },
            {
              role: "user",
              content: `Analyze this document content and provide a title, description, and relevant tags.

Document: "${file.name}"
Content preview:
${contentForAnalysis}

Respond with ONLY this JSON format:
{"title": "descriptive document title", "description": "brief one-sentence description of the document content", "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"]}`,
            },
          ],
          temperature: 0.3,
          max_tokens: 300,
        });

        const responseText = completion.choices[0]?.message?.content || "";
        try {
          const jsonMatch = responseText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            autoTitle = parsed.title || file.name;
            autoDescription = parsed.description || "";
            autoTags = parsed.tags || [];
          }
        } catch {
          autoDescription = extractedText.substring(0, 200);
        }
      } catch {
        autoDescription = extractedText.substring(0, 200);
      }
    } else {
      // For video or unknown files
      autoDescription = `${fileType.toUpperCase()} file: ${file.name}`;
      autoTags = [fileType.toUpperCase()];
    }

    return NextResponse.json({
      type: fileType,
      autoTitle,
      autoDescription,
      autoTags,
      pageCount,
      hasText: !!extractedText,
      textPreview: extractedText?.substring(0, 500) || null,
    });
  } catch (error: unknown) {
    console.error("File analysis error:", error);
    const errMsg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: "Failed to analyze file", details: errMsg },
      { status: 500 }
    );
  }
}
