import { storage } from "#imports";
import { PromptTemplateSpec } from "./prompt/templete";
import { defaultPromptTemplate } from "./prompt";

export interface LLMAPIConfig {
  apiKey: string;
  baseUrl: string;
}

export const llmApiConfig =
  storage.defineItem<LLMAPIConfig>("local:llmApiConfig");

export const llmModel = storage.defineItem<string>("local:llmModel");

export const promptTemplate = storage.defineItem<PromptTemplateSpec>(
  "local:promptTemplate",
  {
    fallback: {
      content: defaultPromptTemplate,
    },
  },
);

// 新增：禁用建议的站点黑名单，存储 hostname 列表
export const disabledSites = storage.defineItem<string[]>(
  "local:disabledSites",
  { fallback: [] },
);

export const loomAgentEnabled = storage.defineItem<boolean>(
  "local:loomAgentEnabled",
  { fallback: true },
);

// 首次启动标记
export const isFirstLaunch = storage.defineItem<boolean>(
  "local:isFirstLaunch",
  { fallback: true },
);
