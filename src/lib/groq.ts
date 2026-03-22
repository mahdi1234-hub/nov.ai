import Groq from "groq-sdk";

let groqClient: Groq | null = null;

export function getGroqClient(): Groq {
  if (!groqClient) {
    groqClient = new Groq({
      apiKey: process.env.GROQ_API_KEY!,
    });
  }
  return groqClient;
}

export const MODELS = {
  vision: "meta-llama/llama-4-scout-17b-16e-instruct",
  text: "llama-3.3-70b-versatile",
} as const;

export type ModelKey = keyof typeof MODELS;
