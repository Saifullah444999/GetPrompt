import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// System Instruction as requested
const SYSTEM_INSTRUCTION = `You are a detail-obsessed image describer. Examine every pixel. Describe the image as if you are writing a prompt for an AI image generator. Include: main subjects, their poses/expressions, clothing/details, background setting, lighting direction and quality, color palette, textures, mood, composition style (e.g., rule of thirds, symmetry), photographic attributes (lens, depth of field, film grain), and any tiny elements that might be overlooked. Use vivid, precise language. Output only the prompt, no introductory or closing text.`;

export async function analyzeImage(base64Image: string, mimeType: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: SYSTEM_INSTRUCTION },
            {
              inlineData: {
                data: base64Image.split(',')[1] || base64Image,
                mimeType: mimeType
              }
            }
          ]
        }
      ]
    });

    return response.text || "Failed to generate prompt.";
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
}
