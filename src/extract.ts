import { genAI } from './geminiClient';
import { getExtractionPrompt } from './prompts';

type SupportedMimeType = 'image/webp' | 'image/png' | 'image/jpeg';

/**
 * Detects the MIME type of an image buffer by inspecting its magic bytes.
 * Falls back to 'image/webp' if unrecognised (imageProcessor always outputs WebP).
 */
function detectMimeType(buffer: Buffer): SupportedMimeType {
  // WebP: "RIFF" at 0-3, "WEBP" at 8-11
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  // PNG: 0x89 50 4E 47 0D 0A 1A 0A
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // Default: imageProcessor always outputs WebP
  return 'image/webp';
}

/**
 * Extracts match data from an image buffer using Google Gemini.
 *
 * @param imageBuffer - The image data as a Buffer
 * @param modelName - The Gemini model to use (default: gemini-2.5-flash-lite)
 * @returns Raw JSON string response from the model
 */
export async function extractFromImage(
  imageBuffer: Buffer,
  modelName: string = 'gemini-2.5-flash-lite'
): Promise<string> {
  const model = genAI.getGenerativeModel({ model: modelName });

  const prompt = getExtractionPrompt();
  const mimeType = detectMimeType(imageBuffer);

  const result = await model.generateContent([
    { text: prompt },
    {
      inlineData: {
        data: imageBuffer.toString('base64'),
        mimeType,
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
