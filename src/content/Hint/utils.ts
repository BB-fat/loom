import { CaretInfo } from "@/lib/caret";

export const isInputLike = (
  el: HTMLElement | null,
): el is HTMLInputElement | HTMLTextAreaElement => {
  return (
    !!el &&
    (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
  );
};

export const insertSuggestionAtCaret = (el: HTMLElement, text: string) => {
  if (!text) return;
  if (isInputLike(el)) {
    const input = el;
    const s = input.selectionStart ?? 0;
    const e = input.selectionEnd ?? s;
    const before = input.value.slice(0, s);
    const after = input.value.slice(e);
    input.value = before + text + after;
    const newPos = s + text.length;
    input.setSelectionRange(newPos, newPos);
    input.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: text,
      }),
    );
    return;
  }

  // contenteditable
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  range.deleteContents();
  const tn = document.createTextNode(text);
  range.insertNode(tn);
  const newRange = document.createRange();
  newRange.setStartAfter(tn);
  newRange.collapse(true);
  sel.removeAllRanges();
  sel.addRange(newRange);
  (el as HTMLElement).dispatchEvent(
    new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
      data: text,
    }),
  );
};

export const isAtEnd = (caretInfo: CaretInfo): boolean => {
  if (!caretInfo?.element) return false;
  const el = caretInfo.element as HTMLElement;
  if (isInputLike(el)) {
    const input = el;
    const s = input.selectionStart ?? 0;
    const e = input.selectionEnd ?? s;
    if (s != null && e != null && s !== e) return false; // 有选区视为中间
    const caretPos = input.selectionDirection === "backward" ? s : e;
    const len = (input.value ?? "").length;
    return caretPos === len;
  }
  // contenteditable
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return false;
  if (!sel.isCollapsed) return false; // 有选区视为中间
  try {
    const range = sel.getRangeAt(0).cloneRange();
    const focusNode = sel.focusNode;
    const focusOffset = sel.focusOffset ?? 0;
    if (!focusNode) return false;
    range.setStart(focusNode, focusOffset);
    // 设到根元素尾部
    range.setEnd(el, el.childNodes.length);
    const rest = range.toString();
    return rest.length === 0;
  } catch {
    return false;
  }
};
