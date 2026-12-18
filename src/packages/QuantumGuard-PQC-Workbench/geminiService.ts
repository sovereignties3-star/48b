
import { GoogleGenAI } from "@google/genai";
import { AuditLogEntry, ApplicationSettings } from './types';

export const getSecurityAdvisorInsight = async (logs: AuditLogEntry[], settings: ApplicationSettings) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Condense logs for analysis
  const logSummary = logs.slice(0, 10).map(l => `${l.timestamp}: ${l.eventType} (${l.status})`).join('\n');
  
  const prompt = `
    As a World-Class Senior Post-Quantum Cryptography (PQC) Security Advisor, analyze the current state of our cryptographic workbench and provide 3-4 concise, high-impact bullet points of advice.
    
    Current Settings:
    - Compliance Mode: ${settings.pqcComplianceMode}
    - Min Security Level: ${settings.minSecurityLevelForCriticalOps} bits
    - Auto-Rotation: ${settings.autoKeyRotationEnabled ? 'Enabled' : 'Disabled'}
    
    Recent Audit Trail:
    ${logSummary}
    
    Analyze potential risks, suggest improvements for quantum resilience, and comment on the current operational health. 
    Keep the tone professional and strategic. Respond in Markdown.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Advisor Error:", error);
    return "Error: Unable to reach the Security Advisor at this time. Please check your connectivity.";
  }
};
