import ModelClient from "@azure-rest/ai-inference";
import { AzureKeyCredential } from "@azure/core-auth";
import { config } from "./config";

if (!config.githubToken) {
  throw new Error("GITHUB_TOKEN is required for GitHub Models client");
}

export const githubClient = ModelClient(
  "https://models.inference.ai.azure.com",
  new AzureKeyCredential(config.githubToken)
);
