import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

const genAI = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const getGeminiResponse = async (prompt: string, history: any[] = []): Promise<string> => {
  if (!genAI) throw new Error("No API key");

  const response = await genAI.models.generateContent({
    model: "gemini-2.0-flash",
    config: {
      systemInstruction:
        "You are the NoiseMap AI Assistant, an expert in urban acoustics and environmental health. Provide data-driven insights about noise pollution, its health impacts, and urban planning solutions. Use a professional, technical, yet accessible tone. Keep responses concise (2-3 sentences max).",
    },
    contents: [
      ...history.map((h) => ({
        role: h.role,
        parts: [{ text: h.content }],
      })),
      { role: "user", parts: [{ text: prompt }] },
    ],
  });

  return response.text ?? "I could not process that request.";
};

export const getSmartInsights = async (noiseData: any): Promise<any[]> => {
  if (!genAI) return [];

  const result = await genAI.models.generateContent({
    model: "gemini-2.0-flash",
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `Based on the following urban noise data, generate 4 smart insights.
        Data: ${JSON.stringify(noiseData)}
        Format as a JSON array with objects: { title, desc, type } where type is one of: warning, info, success, neutral.`,
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            desc: { type: Type.STRING },
            type: { type: Type.STRING, enum: ["warning", "info", "success", "neutral"] },
          },
          required: ["title", "desc", "type"],
        },
      },
    },
  });

  try {
    return JSON.parse(result.text ?? "[]");
  } catch {
    return [];
  }
};
