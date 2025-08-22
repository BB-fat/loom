import { createCaretObservable } from "@/lib/caret";

export default function main() {
  console.log("[loom] Hello content.");

  // Create a floating element rendered at the caret position
  const caretWidget = document.createElement("div");
  caretWidget.setAttribute("data-loom-caret-widget", "");
  caretWidget.textContent = "Tab";
  const style = caretWidget.style;
  style.position = "absolute";
  style.left = "0px";
  style.top = "0px";
  style.transform = "translateY(-100%)";
  style.zIndex = "2147483647";
  style.padding = "2px 6px";
  style.borderRadius = "6px";
  style.background = "#111827"; // gray-900
  style.color = "#ffffff";
  style.fontSize = "12px";
  style.lineHeight = "1";
  style.fontFamily =
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, 'Apple Color Emoji', 'Segoe UI Emoji'";
  style.boxShadow = "0 4px 10px rgba(0,0,0,0.2)";
  style.pointerEvents = "none";
  style.userSelect = "none";
  style.display = "none";
  document.body.appendChild(caretWidget);

  // Create ghost text element shown right after the caret
  const ghostText = document.createElement("div");
  ghostText.setAttribute("data-loom-ghost-text", "");
  ghostText.textContent = "Hello World";
  const ghostStyle = ghostText.style;
  ghostStyle.position = "absolute";
  ghostStyle.left = "0px";
  ghostStyle.top = "0px";
  ghostStyle.zIndex = "2147483647";
  ghostStyle.pointerEvents = "none";
  ghostStyle.userSelect = "none";
  ghostStyle.whiteSpace = "pre"; // respect spaces for input/textarea
  ghostStyle.background = "transparent";
  ghostStyle.border = "none";
  ghostStyle.margin = "0";
  ghostStyle.padding = "0";
  ghostStyle.opacity = "0.35"; // lighter like ghost suggestion
  ghostStyle.display = "none";
  document.body.appendChild(ghostText);

  let lastTargetEl: HTMLElement | null = null;

  const isInputLike = (
    el: HTMLElement | null,
  ): el is HTMLInputElement | HTMLTextAreaElement => {
    return (
      !!el &&
      (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
    );
  };

  const insertSuggestionAtCaret = (el: HTMLElement, text: string) => {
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
    el.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: text,
      }),
    );
  };

  const syncGhostStyleFromTarget = (el: HTMLElement) => {
    try {
      const cs = window.getComputedStyle(el);
      ghostStyle.fontFamily = cs.fontFamily;
      ghostStyle.fontSize = cs.fontSize;
      ghostStyle.fontWeight = cs.fontWeight as string;
      ghostStyle.fontStyle = cs.fontStyle;
      ghostStyle.letterSpacing = cs.letterSpacing;
      ghostStyle.lineHeight = cs.lineHeight;
      ghostStyle.color = cs.color;
      // Keep ghost text inline metrics consistent with target's wrapping
      ghostStyle.whiteSpace = cs.whiteSpace || ghostStyle.whiteSpace;
    } catch {
      // If computed style fails, keep defaults
    }
  };

  const subscription = createCaretObservable().subscribe((info) => {
    console.log("[loom] caret-change", info);

    if (!caretWidget) {
      console.error("[loom] caret-widget not found");
      return;
    }

    // Update caretWidget position
    if (info && info.pageRect) {
      const { left, top } = info.pageRect;
      caretWidget.style.left = `${left}px`;
      caretWidget.style.top = `${top}px`;
      caretWidget.style.display = "block";
    } else {
      caretWidget.style.display = "none";
    }

    // Ghost text: show right after caret when there is a focused editable without selection
    if (info && info.pageRect && info.element) {
      // Sync style when focus target changes
      const el = info.element as HTMLElement;
      if (el !== lastTargetEl) {
        lastTargetEl = el;
        syncGhostStyleFromTarget(el);
      }

      const hasSelection = Boolean(
        (info.selectionStart != null &&
          info.selectionEnd != null &&
          info.selectionStart !== info.selectionEnd) ||
          (info.selectionText && info.selectionText.length > 0),
      );

      if (!info.isComposing && !hasSelection) {
        const { left, top } = info.pageRect;
        ghostText.textContent = "Hello World";
        ghostStyle.left = `${left}px`;
        ghostStyle.top = `${top}px`;
        ghostStyle.display = "block";
      } else {
        ghostStyle.display = "none";
      }
    } else {
      ghostStyle.display = "none";
    }
  });

  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === "Tab" && ghostStyle.display !== "none" && lastTargetEl) {
      e.preventDefault();
      insertSuggestionAtCaret(lastTargetEl, ghostText.textContent || "");
      ghostStyle.display = "none";
    }
  };
  document.addEventListener("keydown", onKeydown, true);

  // Cleanup if the page unloads
  window.addEventListener(
    "pagehide",
    () => {
      try {
        subscription.unsubscribe();
        if (caretWidget.parentNode) {
          caretWidget.parentNode.removeChild(caretWidget);
        }
        if (ghostText.parentNode) {
          ghostText.parentNode.removeChild(ghostText);
        }
        document.removeEventListener("keydown", onKeydown, true);
      } catch {
        // Swallow errors to not break the page
      }
    },
    { once: true },
  );
}
