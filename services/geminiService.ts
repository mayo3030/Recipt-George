
import { GoogleGenAI, Type } from "@google/genai";
import { Invoice } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function parseInvoicesFromText(text: string): Promise<Invoice[]> {
  const prompt = `
    You are an elite Medical Billing AI. Extract patient data into a structured JSON array.
    
    CRITICAL: Insurance emails often appear after "e:", "email:", or "to:". 
    Example: "e: admin@helphome.au" or "invoice@planpartners.com.au". 
    Always capture this as 'recipientEmail'.

    Logic:
    - Each patient is a separate Invoice object.
    - Dates like "22.12" mean 22/12/2024 or 2025. Ensure standard DD/MM/YYYY format.
    - Default Rate: $183.99/hr if not specified.
    - Travel: If travel is mentioned (e.g., $46/day), add it as a separate line item FOR EACH DATE listed for that patient.
    - Type: "inv" = Invoice (isReceipt: false), "receipt" = Receipt (isReceipt: true).
    
    Data:
    ${text}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            invoiceNumber: { type: Type.STRING },
            date: { type: Type.STRING },
            clientName: { type: Type.STRING },
            recipientEmail: { type: Type.STRING },
            ccEmail: { type: Type.STRING },
            billTo: { type: Type.STRING },
            isReceipt: { type: Type.BOOLEAN },
            totalAmount: { type: Type.NUMBER },
            sessions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.STRING },
                  description: { type: Type.STRING },
                  unitPrice: { type: Type.NUMBER },
                  quantity: { type: Type.STRING },
                  total: { type: Type.NUMBER }
                },
                required: ["date", "description", "unitPrice", "quantity", "total"]
              }
            }
          },
          required: ["id", "invoiceNumber", "date", "clientName", "recipientEmail", "sessions", "totalAmount", "isReceipt"]
        }
      }
    }
  });

  try {
    const textOutput = response.text || "[]";
    return JSON.parse(textOutput);
  } catch (error) {
    console.error("Gemini Parse Fail", error);
    throw new Error("AI data extraction failed. Please check your text format.");
  }
}
