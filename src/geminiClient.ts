import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "./config";

if (!config.geminiApiKey) {
  throw new Error("GEMINI_API_KEY is required for Gemini client");
}

export const genAI = new GoogleGenerativeAI(config.geminiApiKey);
