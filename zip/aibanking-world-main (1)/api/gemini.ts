import type { VercelRequest, VercelResponse } from "@vercel/node";
// USE THE NEW EXPORT
import { createClient } from "@google/genai";

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // 1. Strict Method Check
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { prompt, sessionId } = req.body;

    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Invalid prompt" });
    }

    // 2. SOVEREIGN CLIENT INITIALIZATION
    // The new SDK uses createClient, not 'new GoogleGenAI'
    const client = createClient({ 
      apiKey: process.env.GEMINI_API_KEY || "" 
    });

    // 3. GENERATION EXECUTION
    // The content structure MUST follow the role/parts schema in the new SDK
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash", // Use 2.0 Flash for low-latency dashboard pulses
      contents: [{
        role: "user",
        parts: [{ text: prompt }]
      }],
    });

    // 4. EXTRACT TEXT
    const aiText = response.candidates[0].content.parts[0].text;

    return res.status(200).json({
      text: aiText,
      sessionId,
    });

  } catch (err) {
    console.error("Quantum AI Core Error:", err);
    return res.status(500).json({
      error: "Sovereign Intelligence Node Offline",
      details: err instanceof Error ? err.message : "Unknown Handshake Failure"
    });
  }
}