
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

export const getSmartGuidance = async (taskName: string, complexity: string, urgency: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `CONTEXT: The user is in a state of high cognitive load within a banking application.
      CURRENT TASK: "${taskName}" (Complexity: ${complexity}, Urgency: ${urgency}).
      GOAL: Provide exactly two sentences of calming, ultra-concise guidance or a professional shortcut tip to reduce mental friction.`,
      config: {
        temperature: 0.6,
        topP: 0.9,
        maxOutputTokens: 120,
      }
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Guidance Error:", error);
    return "Focus on the primary input field. You're handling this well.";
  }
};

export const summarizeDataDisplay = async (dataDescription: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `The user is overwhelmed. Summarize the following complex financial data into a single, reassuring, high-level sentence: "${dataDescription}"`,
      config: {
        temperature: 0.4,
      }
    });
    return response.text;
  } catch (error) {
    return "Your financial assets are currently performing within expected parameters.";
  }
};
