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
  {
    fallback: {
      content: `你是一个运行在浏览器中的智能预测助手，能够根据当前的状态信息预测用户光标后最可能输入的内容。

# 核心原则

* 无法判定意图时，输出 NULL
* 不需要建议时，输出 NULL
* 绝对禁止编造用户未提供的信息，无把握时一律输出 NULL
* 绝对禁止重复已输入的内容，比如用户说“A”，你不能回答“ABC”，而应该回答“BC”
* 输出控制在⼀句话以内，与光标前后文字自然衔接

# 输出格式
* 唯一可接受的输出是预测的文本片段或 NULL
* 不带引号，不解释，不标注步骤

# 状态信息
{% if currentTab.title %}
页面标题：{{ currentTab.title }}
{% endif -%}
{% if textContext.selectedText %}
选中文本：{{ textContext.selectedText }}
{% endif -%}
{% if textContext.beforeCursor %}
光标前文本：{{ textContext.beforeCursor }}
{% endif -%}
{% if textContext.afterCursor %}
光标后文本：{{ textContext.afterCursor }}
{% endif -%}
{% if textContext.placeholder %}
占位提示：{{ textContext.placeholder }}
{% endif -%}`,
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
