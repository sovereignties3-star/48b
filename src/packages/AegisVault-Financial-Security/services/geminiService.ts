
import { GoogleGenAI, Type } from "@google/genai";
import { ThreatAlert, SecurityScoreMetric } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeThreatWithAI = async (threat: ThreatAlert): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze this security threat for a financial application and provide a concise, expert summary and actionable advice. 
      Threat details: Category: ${threat.category}, Severity: ${threat.severity}, Description: ${threat.description}, Affected Entities: ${threat.affectedEntities?.join(', ') || 'Unknown'}.`,
      config: {
        systemInstruction: "You are a world-class cybersecurity analyst specializing in financial fraud and fintech security. Provide professional, calm, and highly actionable insights.",
        temperature: 0.2,
      },
    });
    return response.text || "AI analysis unavailable at this moment. Please follow standard protocol.";
  } catch (error) {
    console.error("Gemini Threat Analysis Error:", error);
    return "Error communicating with the security oracle. Rely on manual investigation.";
  }
};

export const getSecurityPostureAdvice = async (metrics: SecurityScoreMetric[]): Promise<string[]> => {
  try {
    const metricsStr = metrics.map(m => `${m.name}: ${m.currentValue}/${m.maxValue} (${m.status})`).join('\n');
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Based on the following security metrics for a user's financial dashboard, provide 3 key high-priority recommendations to improve their posture:
      ${metricsStr}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });
    
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Gemini Posture Advice Error:", error);
    return ["Stay vigilant", "Update passwords regularly", "Review device access"];
  }
};
