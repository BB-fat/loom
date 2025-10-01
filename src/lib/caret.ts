/*
  Caret detection utilities for editable elements.
  Supports: input, textarea, contenteditable.
*/

import { distinctUntilChanged, Observable } from "rxjs";
import { isEqual } from "./equal";

export type EditableElement =
  | HTMLInputElement
  | HTMLTextAreaElement
  | HTMLElement;

export interface SelectionInfo {
  start?: number;
  end?: number;
  direction?: "forward" | "backward" | "none";
  text?: string;
}

export interface CaretInfo {
  element: EditableElement;
  isComposing: boolean;
  selection?: SelectionInfo;
  rect?: DOMRect;
  pageRect?: { left: number; top: number; width: number; height: number };
  lineHeight?: number;
}

/**
 * Creates an RxJS Observable that emits caret position information.
 * The Observable will emit CaretInfo when the caret position changes,
 * or null when no editable element is focused.
 *
 * @example
 * ```typescript
 * import { createCaretObservable } from './caret';
 *
 * const caretInfo$ = createCaretObservable();
 *
 * const subscription = caretInfo$.subscribe(info => {
 *   if (info) {
 *     if (info.selection) {
 *       console.log('Selection:', info.selection.start, info.selection.end);
 *       console.log('Selected text:', info.selection.text);
 *     } else {
 *       console.log('Caret position with no selection');
 *     }
 *   } else {
 *     console.log('No editable element focused');
 *   }
 * });
 *
 * // Don't forget to unsubscribe when done
 * subscription.unsubscribe();
 * ```
 */
export function createCaretObservable(): Observable<CaretInfo | null> {
  return new Observable<CaretInfo | null>((subscriber) => {
    const unsubscribe = installCaretObservers((caretInfo) => {
      subscriber.next(caretInfo);
    });
    return unsubscribe;
  }).pipe(distinctUntilChanged((prev, curr) => isEqual(prev, curr)));
}

function getFocusedEditableElement(): EditableElement | null {
  // Disable functionality in iframe context
  if (window.self !== window.top) {
    console.warn("[loom] in iframe, disable caret detection");
    return null;
  }

  const active = (document.activeElement || null) as HTMLElement | null;
  if (!active) return null;

  if (active instanceof HTMLTextAreaElement) return active;
  if (active instanceof HTMLInputElement) {
    const type = active.getAttribute("type")?.toLowerCase() || "text";
    const editableInputTypes = new Set([
      "text",
      "search",
      "url",
      "tel",
      "email",
      "password",
      "number",
    ]);
    if (editableInputTypes.has(type) && !active.readOnly && !active.disabled)
      return active;
    return null;
  }

  const isContentEditable = active.isContentEditable;
  if (isContentEditable) return active;

  return null;
}

function computeCaretInfo(isComposing: boolean): CaretInfo | null {
  const element = getFocusedEditableElement();
  if (!element) return null;
  let rect: DOMRect | undefined;
  let selection: SelectionInfo | undefined;
  let lineHeight: number | undefined;

  if (
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLInputElement
  ) {
    const input = element;
    const start = input.selectionStart ?? undefined;
    const end = input.selectionEnd ?? undefined;
    const dir = input.selectionDirection;
    const direction = dir == null ? undefined : dir;

    // 检查是否有选中的文本
    if (start != null && end != null && start !== end && input.value) {
      selection = {
        start,
        end,
        direction,
        text: input.value.slice(start, end),
      };
    }

    rect = getCaretRectForInputLike(input);
    lineHeight = getLineHeight(input);
  } else {
    rect = getCaretRectForContentEditable(element);
    // Get the correct window object for the element (may be in an iframe)
    const ownerWindow = element.ownerDocument?.defaultView || window;
    const sel = ownerWindow.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const text = range.toString();

      // 检查是否有选中的文本
      if (text && text.length > 0) {
        selection = { text };
      }
    }
    lineHeight = getLineHeight(element);
  }

  // Get the correct window object for scroll position
  const ownerWindow = element.ownerDocument?.defaultView || window;
  const pageRect = rect
    ? {
        left: rect.left + ownerWindow.scrollX,
        top: rect.top + ownerWindow.scrollY,
        width: rect.width,
        height: rect.height,
      }
    : undefined;

  return {
    element,
    isComposing,
    selection,
    rect,
    pageRect,
    lineHeight,
  };
}

function installCaretObservers(onChange: (info: CaretInfo | null) => void) {
  let composing = false;
  let rafToken = 0;

  const schedule = () => {
    if (rafToken) return;
    rafToken = requestAnimationFrame(() => {
      rafToken = 0;
      try {
        onChange(computeCaretInfo(composing));
      } catch {
        // Swallow errors to not break the page
      }
    });
  };

  const onFocus = () => schedule();
  const onBlur = () => schedule();
  const onInput = () => schedule();
  const onSelectionChange = () => schedule();
  const onKeyUp = () => schedule();
  const onKeyDown = () => schedule();
  const onScroll = () => schedule();
  const onResize = () => schedule();

  const onCompositionStart = () => {
    composing = true;
    schedule();
  };
  const onCompositionEnd = () => {
    composing = false;
    schedule();
  };

  document.addEventListener("focusin", onFocus, true);
  document.addEventListener("focusout", onBlur, true);
  document.addEventListener("input", onInput, true);
  document.addEventListener("selectionchange", onSelectionChange, true);
  document.addEventListener("keyup", onKeyUp, true);
  document.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("scroll", onScroll, true);
  window.addEventListener("resize", onResize, true);
  document.addEventListener("compositionstart", onCompositionStart, true);
  document.addEventListener("compositionend", onCompositionEnd, true);

  // Initial call
  schedule();

  return () => {
    document.removeEventListener("focusin", onFocus, true);
    document.removeEventListener("focusout", onBlur, true);
    document.removeEventListener("input", onInput, true);
    document.removeEventListener("selectionchange", onSelectionChange, true);
    document.removeEventListener("keyup", onKeyUp, true);
    document.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("scroll", onScroll, true);
    window.removeEventListener("resize", onResize, true);
    document.removeEventListener("compositionstart", onCompositionStart, true);
    document.removeEventListener("compositionend", onCompositionEnd, true);
    if (rafToken) cancelAnimationFrame(rafToken);
  };
}

function getLineHeight(element: HTMLElement): number | undefined {
  const style = window.getComputedStyle(element);
  const lineHeightStr = style.lineHeight;
  if (!lineHeightStr || lineHeightStr === "normal") return undefined;
  const parsed = parseFloat(lineHeightStr);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function getCaretRectForContentEditable(
  root: HTMLElement,
): DOMRect | undefined {
  // Get the correct window object for the element (may be in an iframe)
  const ownerWindow = root.ownerDocument?.defaultView || window;
  const selection = ownerWindow.getSelection();
  if (!selection || selection.rangeCount === 0) return undefined;
  const range = selection.getRangeAt(0);
  if (!range) return undefined;
  const collapsed = range.cloneRange();
  if (selection.isCollapsed) {
    if (selection.focusNode) {
      collapsed.setStart(selection.focusNode, selection.focusOffset);
      collapsed.collapse(true);
    }
  } else {
    collapsed.setStart(range.endContainer, range.endOffset);
    collapsed.collapse(true);
  }
  const rect =
    collapsed.getClientRects()[0] || collapsed.getBoundingClientRect();
  if (rect && rect.width === 0 && rect.height === 0) {
    const parentRect = root.getBoundingClientRect();
    return new DOMRect(parentRect.left, parentRect.top, 0, parentRect.height);
  }
  return rect || undefined;
}

function getCaretRectForInputLike(
  input: HTMLInputElement | HTMLTextAreaElement,
): DOMRect | undefined {
  const selectionStart = input.selectionStart ?? 0;
  const selectionEnd = input.selectionEnd ?? selectionStart;
  const direction: "forward" | "backward" | "none" =
    input.selectionDirection ?? "none";
  const caretIndex = direction === "backward" ? selectionStart : selectionEnd;

  const style = window.getComputedStyle(input);
  const isTextArea = input instanceof HTMLTextAreaElement;

  const mirror = document.createElement("div");
  mirror.setAttribute("data-loom-caret-mirror", "");
  mirror.style.position = "fixed"; // viewport-based
  mirror.style.left = "0px";
  mirror.style.top = "0px";
  mirror.style.visibility = "hidden";
  mirror.style.whiteSpace = isTextArea ? "pre-wrap" : "pre";
  mirror.style.wordWrap = isTextArea ? "break-word" : "normal";
  mirror.style.overflow = "auto";
  mirror.style.pointerEvents = "none";
  mirror.style.zIndex = "-1";

  // Copy relevant styles affecting text metrics
  const propertiesToCopy = [
    "boxSizing",
    "width",
    "height",
    "paddingTop",
    "paddingRight",
    "paddingBottom",
    "paddingLeft",
    "borderTopWidth",
    "borderRightWidth",
    "borderBottomWidth",
    "borderLeftWidth",
    "fontFamily",
    "fontSize",
    "fontWeight",
    "fontStyle",
    "letterSpacing",
    "textTransform",
    "textIndent",
    "textAlign",
    "lineHeight",
  ] as const;
  for (const prop of propertiesToCopy) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (mirror.style as any)[prop] = (style as any)[prop];
  }

  // Avoid wrapping artifacts for single-line input
  if (!isTextArea) {
    mirror.style.height = "auto";
  }

  // Build text before caret and caret marker
  const valueBeforeCaret = input.value.substring(0, caretIndex);
  const valueAfterCaret = input.value.substring(caretIndex);

  const textBeforeNode = document.createTextNode(valueBeforeCaret);
  const caretMarker = document.createElement("span");
  // Zero-width non-joiner as caret placeholder
  caretMarker.textContent = "\u200c";
  caretMarker.style.display = "inline-block";
  caretMarker.style.width = "0px";
  caretMarker.style.height = "1em";
  const textAfterNode = document.createTextNode(valueAfterCaret);

  mirror.appendChild(textBeforeNode);
  mirror.appendChild(caretMarker);
  mirror.appendChild(textAfterNode);

  // Size mirror to match input's inner box
  const inputRect = input.getBoundingClientRect();
  mirror.style.width = `${inputRect.width}px`;
  if (isTextArea) mirror.style.height = `${inputRect.height}px`;

  document.body.appendChild(mirror);

  // Sync scroll
  mirror.scrollTop = input.scrollTop;
  mirror.scrollLeft = input.scrollLeft;

  const markerRect = caretMarker.getBoundingClientRect();
  const result = new DOMRect(
    // Clamp within input rect horizontally
    Math.min(Math.max(markerRect.left, 0), inputRect.right) + 0,
    Math.min(Math.max(markerRect.top, 0), inputRect.bottom) + 0,
    0,
    markerRect.height,
  );

  document.body.removeChild(mirror);

  // Fallback: if markerRect is 0,0 then return input's top-left
  if (!Number.isFinite(result.left) || !Number.isFinite(result.top)) {
    return new DOMRect(inputRect.left, inputRect.top, 0, inputRect.height);
  }

  // Translate from mirror (viewport at 0,0) to input position by offsetting to input's left/top
  const dx = inputRect.left;
  const dy = inputRect.top;
  return new DOMRect(result.left + dx, result.top + dy, 0, result.height);
}
