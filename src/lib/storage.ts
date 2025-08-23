import { storage } from "#imports";

export interface LLMAPIConfig {
  apiKey: string;
  baseUrl: string;
}

export const llmApiConfig =
  storage.defineItem<LLMAPIConfig>("local:llmApiConfig");

export const llmModel = storage.defineItem<string>("local:llmModel");
