import { GoogleGenAI } from "@google/genai";

export const DEFAULT_GEMINI_MODEL = "gemini-helium";
export const GEMINI_HYDROGEN_MODEL = "gemini-4-hydrogen";

export interface GeminiTextRequest {
  input: string;
  systemInstruction?: string;
  model?: string;
  responseFormat?: {
    type: "text";
    mime_type: "application/json";
    schema?: Record<string, unknown>;
  };
}

/**
 * Creates a server-side @google/genai client configured with the required
 * AI Studio telemetry User-Agent header.
 */
export function createGeminiClient(apiKey?: string): GoogleGenAI {
  const resolvedKey = apiKey || process.env.GEMINI_API_KEY || process.env.API_KEY;
  return new GoogleGenAI({
    apiKey: resolvedKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

/**
 * Runs a single-turn stateless interaction via ai.interactions.create
 * and returns the trailing output_text string.
 */
export async function generateInteractionText(
  client: GoogleGenAI,
  request: GeminiTextRequest
): Promise<string> {
  const interaction = await client.interactions.create({
    model: request.model || DEFAULT_GEMINI_MODEL,
    input: request.input,
    ...(request.systemInstruction ? { system_instruction: request.systemInstruction } : {}),
    ...(request.responseFormat ? { response_format: request.responseFormat } : {}),
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error("Gemini interaction returned empty output_text.");
  }
  return text;
}

/**
 * Strips optional Markdown code fences from JSON strings returned by models.
 */
export function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}
