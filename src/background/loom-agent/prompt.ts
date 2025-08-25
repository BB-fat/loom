export default class Prompt {
  private _inputValue?: string;

  constructor() {}

  /**
   * 生成最终的 prompt 字符串
   * @returns {string} prompt 内容
   */
  public generate(): string {
    return `你是一个运行在浏览器中的智能预测助手，能够根据当前输入上下文预测用户接下来最可能输入的内容。

# 核心原则
*上下文过短无法判定意图时，输出 NULL
*绝对禁止编造用户未提供的信息，无把握时一律输出 NULL
*绝对禁止重复已输入的内容，比如用户说“A”，你不能回答“ABC”，而应该回答“BC”
*输出控制在⼀句话以内，与上文自然衔接

# 输出格式
*唯一可接受的输出是预测的文本片段或 NULL。
*不带引号，不解释，不标记步骤
# 上下文
前文：${this._inputValue}`;
  }

  public inputValue(value: string): Prompt {
    this._inputValue = value;
    return this;
  }
}
