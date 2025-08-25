import { storage } from "#imports";
import { PromptTemplateSpec } from "./prompt/templete";

export interface LLMAPIConfig {
  apiKey: string;
  baseUrl: string;
}

export const llmApiConfig =
  storage.defineItem<LLMAPIConfig>("local:llmApiConfig");

export const llmModel = storage.defineItem<string>("local:llmModel");

export const promptTemplate = storage.defineItem<PromptTemplateSpec>(
  "local:promptTemplate",
);
