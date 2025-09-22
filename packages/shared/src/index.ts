export * from "./browser-context.ts";
export * from "./suggestion.ts";

import type { CursorInfo } from "./browser-context.ts";

function truncateFromStart(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength);
}

function truncateFromEnd(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(-maxLength);
}

/**
 * 限制 CursorInfo 中所有 string 字段的最大长度
 * - beforeCursor: 保留最后 maxLength 个字符
 * - afterCursor/selectedText/placeholder: 保留最前面 maxLength 个字符
 */
export function limitCursorInfoStrings(
  cursorInfo: CursorInfo,
  maxLength: number = 200,
): CursorInfo {
  const limited: CursorInfo = {
    beforeCursor:
      typeof cursorInfo.beforeCursor === "string"
        ? truncateFromEnd(cursorInfo.beforeCursor, maxLength)
        : cursorInfo.beforeCursor,
    afterCursor:
      typeof cursorInfo.afterCursor === "string"
        ? truncateFromStart(cursorInfo.afterCursor, maxLength)
        : cursorInfo.afterCursor,
    selectedText:
      typeof cursorInfo.selectedText === "string"
        ? truncateFromStart(cursorInfo.selectedText, maxLength)
        : cursorInfo.selectedText,
    placeholder:
      typeof cursorInfo.placeholder === "string"
        ? truncateFromStart(cursorInfo.placeholder, maxLength)
        : cursorInfo.placeholder,
    isComposing: cursorInfo.isComposing,
  };

  return limited;
}
