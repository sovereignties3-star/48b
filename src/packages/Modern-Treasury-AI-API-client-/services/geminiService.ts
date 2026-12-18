import { GoogleGenAI } from "@google/genai";

// In a real app, this would be a secure environment variable.
// For this prototype, we assume process.env.API_KEY is available.
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  // We can't throw here because it's a client-side app.
  // We'll handle the error state in the component.
  console.error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const model = "gemini-2.5-flash-preview-04-17";

/**
 * Generates a Modern Treasury API request body from payment details using Gemini.
 */
export const generateMtRequestFromPayment = async (
    amount: number,
    currency: string,
    description: string
): Promise<{ resourceType: string; jsonData: object }> => {
    
    if (!API_KEY) {
        throw new Error("Gemini API Key is not configured.");
    }
    
    // Simulate a Google Pay successful transaction payload
    const simulatedGPayPayload = {
        transactionId: `GPA.${Math.random().toString(36).substring(2, 15)}`,
        paymentMethodData: {
            description: "Visa •••• 1234",
            tokenizationData: {
                type: "PAYMENT_GATEWAY",
                token: "example_payment_token"
            },
            type: "CARD"
        },
        transactionInfo: {
            totalPrice: amount.toFixed(2),
            totalPriceStatus: "FINAL",
            currencyCode: currency,
        }
    };
    
    const prompt = `
        You are an expert system that integrates Google Pay transactions into the Modern Treasury platform.
        Your task is to convert a Google Pay transaction payload into the correct Modern Treasury API request format.

        The Google Pay transaction is for: "${description}".
        The payload is:
        ${JSON.stringify(simulatedGPayPayload, null, 2)}

        Based on this, generate a JSON object for a Modern Treasury API call.
        The goal is to create an 'Expected Payment' to track this incoming payment.

        The final output should be a single JSON object with two keys:
        1. "resourceType": Should be "Expected Payments".
        2. "jsonData": The JSON payload for the Modern Treasury 'Expected Payments' API endpoint.

        The 'jsonData' should include:
        - "amount_upper_bound": The payment amount in cents (integer).
        - "amount_lower_bound": The payment amount in cents (integer).
        - "direction": Should be "credit".
        - "type": Should be "ach".
        - "currency": The currency code from the transaction.
        - "metadata": An object containing the Google Pay transaction ID and the user's description.

        Do not include any explanations or markdown formatting (like \`\`\`json). Just the raw JSON object.
    `;

    const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
        },
    });

    const text = response.text.trim();
    const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
    const match = text.match(fenceRegex);
    const jsonStr = match && match[2] ? match[2].trim() : text;
    
    try {
        const parsedData = JSON.parse(jsonStr);
        if (typeof parsedData.resourceType === 'string' && typeof parsedData.jsonData === 'object') {
            return parsedData;
        } else {
            throw new Error("Invalid JSON structure from AI.");
        }
    } catch (e) {
        console.error("Failed to parse JSON response from Gemini:", e);
        console.error("Raw Gemini response text:", text);
        throw new Error("AI failed to generate a valid request. Please try again.");
    }
};
