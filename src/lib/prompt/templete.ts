import { Liquid } from "liquidjs";
import InMemoryFS from "./in-memory-fs";
export type PromptTemplatePartials = Record<string, string>;

export interface PromptTemplateSpec {
  content: string;
  partials?: PromptTemplatePartials;
}

export class PromptTemplate {
  public content: string;
  public partials: PromptTemplatePartials;

  constructor(args: PromptTemplateSpec) {
    this.content = args.content || "";
    this.partials = { ...(args.partials || {}) };
  }

  public validate(): PromptTemplateValidationResult {
    return validateTemplateContent(this.content, this.partials);
  }

  public static createDefault(): PromptTemplate {
    const content = `你是一个运行在浏览器中的智能预测助手，能够根据当前输入上下文预测用户接下来最可能输入的内容。

# 核心原则
{% render 'principles' %}

# 输出格式
*唯一可接受的输出是预测的文本片段或 NULL。
*不带引号，不解释，不标注步骤

# 上下文
前文：{{ input }}
{% if selection %}选中文本：{{ selection }}{% endif %}`;
    const partials = {
      principles: `*上下文过短无法判定意图时，输出 NULL\n*绝对禁止编造用户未提供的信息，无把握时一律输出 NULL\n*绝对禁止重复已输入的内容，比如用户说“A”，你不能回答“ABC”\n*输出控制在一句话以内，与上文自然衔接`,
    };
    return new PromptTemplate({ content, partials });
  }
}

export interface PromptTemplateValidationResult {
  valid: boolean;
  error?: string;
}

export function validateTemplateContent(
  content: string,
  partials: PromptTemplatePartials = {},
): PromptTemplateValidationResult {
  if (!content || content.trim().length === 0) {
    return { valid: false, error: "content 不能为空" };
  }

  try {
    const ext = ".liquid";
    const engine = new Liquid({
      extname: ext,
      relativeReference: false,
      fs: new InMemoryFS(partials, ext),
    });
    const ast = engine.parse(content);
    engine.renderSync(ast, {});
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { valid: false, error: message };
  }

  return { valid: true };
}
