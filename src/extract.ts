import { genAI } from './geminiClient';
import { getExtractionPrompt } from './prompts';

/**
 * Extracts match data from an image buffer using Google Gemini 2.5 Flash-Lite.
 * 
 * @param imageBuffer - The image data as a Buffer
 * @param modelName - The model to use (default: gemini-2.5-flash-lite)
 * @returns Raw JSON string response
 */
export async function extractFromImage(
  imageBuffer: Buffer,
  modelName: string = 'gemini-2.5-flash-lite'
): Promise<string> {
  const model = genAI.getGenerativeModel({ model: modelName });

  const prompt = getExtractionPrompt();
  
  const result = await model.generateContent([
    { text: prompt },
    {
      inlineData: {
        data: imageBuffer.toString('base64'),
        mimeType: 'image/webp'
      }
    }
  ]);

  const response = await result.response;
  const text = response.text();
  
  if (!text) {
    throw new Error('Gemini returned an empty response');
  }

  return text;
}
