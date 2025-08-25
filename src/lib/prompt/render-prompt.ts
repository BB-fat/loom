import { Liquid } from "liquidjs";
import InMemoryFS from "./in-memory-fs";
import { PromptTemplate } from "./templete";

export default function renderPrompt<T extends Record<string, unknown>>(
  template: PromptTemplate,
  variables: T,
  options?: {
    maxLength?: number;
  },
): string {
  const ext = ".liquid";
  const engine = new Liquid({
    extname: ext,
    relativeReference: false,
    fs: new InMemoryFS(template.partials, ext),
  });
  const ast = engine.parse(template.content);
  let out = engine.renderSync(ast, variables);

  // post-process
  const max = options?.maxLength;
  if (typeof max === "number" && max > 0) out = truncateString(out, max);
  return out;
}

function truncateString(value: string, max: number): string {
  if (max <= 0) return value;
  return value.length <= max ? value : value.slice(0, max);
}
