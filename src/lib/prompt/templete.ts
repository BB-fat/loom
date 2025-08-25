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
