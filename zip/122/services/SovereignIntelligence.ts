import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, View } from "../types";

/**
 * SOVEREIGN INTELLIGENCE SERVICE
 * Centralized Brain for Aquarius OS.
 */

class SovereignIntelligence {
  private get ai() {
    const apiKey = (
      (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : '') || 
      (typeof window !== "undefined" ? localStorage.getItem("CUSTOM_GEMINI_KEY") : "") || 
      (import.meta as any).env?.VITE_GEMINI_API_KEY || ""
    );
    
    if (!apiKey) console.warn("Sovereign Link: API Key Missing.");
    return new GoogleGenAI({ apiKey });
  }
  private pro = 'gemini-3.1-pro-preview';
  private flash = 'gemini-3.1-flash-preview';

  /**
   * Command Interpretation
   * Maps natural language to deterministic OS Views.
   */
  async interpretVoiceCommand(transcript: string): Promise<{ view?: View | null; message: string }> {
    const prompt = `Interpret directive: "${transcript}". Target one of these views: ${Object.values(View).join(', ')}.`;

    try {
      const response = await this.ai.models.generateContent({
        model: this.flash,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              view: { 
                type: Type.STRING, 
                enum: Object.values(View),
                nullable: true 
              },
              message: { type: Type.STRING }
            },
            required: ["message"]
          }
        }
      });

      return JSON.parse(response.text || '{"message": "Command error"}');
    } catch (e) {
      console.error("Interpret Error:", e);
      return { message: "Neural link timeout.", view: null };
    }
  }

  async consult(userPrompt: string, context: { transactions: Transaction[], user: any }) {
    const systemInstruction = `You are Quantum, the intelligence unit for the Sovereign Singularity. Architect: James Burvel O’Callaghan III. Liquid Assets: $${context.user.usdBalance}. Advice must be elite, direct, and zero-ego.`;
    
    try {
      const response = await this.ai.models.generateContent({
        model: this.pro,
        contents: userPrompt,
        config: { systemInstruction, temperature: 0.7 }
      });
      return { text: response.text || "Handshake interrupted.", confidence: 1.0 };
    } catch (e) {
      return { text: "Handshake interrupted.", confidence: 0 };
    }
  }

  async forge(directive: string) {
    const prompt = `Generate React TypeScript code for: ${directive}. Return raw code only, no markdown blocks.`;
    const response = await this.ai.models.generateContent({
      model: this.flash,
      contents: prompt,
      config: { temperature: 0.2 }
    });
    return response.text || "";
  }
}

export const brain = new SovereignIntelligence();
