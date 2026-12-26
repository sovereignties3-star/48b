import { GoogleGenAI, GenerateContentParameters, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const FALLBACK_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite"
];

export async function callAiWithRetry(
  params: Omit<GenerateContentParameters, 'model'>,
  initialModel: string = "gemini-3.8-flash"
): Promise<GenerateContentResponse> {
  const modelsToTry = [initialModel, ...FALLBACK_MODELS.filter(m => m !== initialModel)];
  
  let lastError: any;
  for (const model of modelsToTry) {
    try {
      return await ai.models.generateContent({
        ...params,
        model: model,
      });
    } catch (error: any) {
      lastError = error;
      // If it's a rate limit error (429), try the next model
      if (error?.status === 429 || error?.message?.includes('RESOURCE_EXHAUSTED')) {
        console.warn(`Model ${model} exhausted, trying next...`);
        continue;
      }
      // For other errors, rethrow immediately
      throw error;
    }
  }
  
  throw lastError;
}
