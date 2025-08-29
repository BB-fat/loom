import { useKeyboardListener } from "@/hooks/keyboard";
import { useRef, useState, useEffect, useMemo } from "react";
import behaviorTracker from "@/content/behavior-tracker";
import suggestionClient from "@/content/suggestion-client";
import { useObservable } from "@/hooks/observable";
import { filter, map } from "rxjs";
import { disabledSites } from "@/lib/storage";
import useWXTStorage from "@/hooks/use-wxt-storage";
import { isAtEnd, insertSuggestionAtCaret } from "./utils";
import GhostTextInline from "./GhostTextInline";
import GhostTextBubble from "./GhostTextBubble";

export default function GhostText() {
  const lastTargetEl = useRef<HTMLElement | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);

  const caretInfo = useObservable(behaviorTracker.caretObservable);

  const show = !!(suggestion && caretInfo?.element && !caretInfo.isComposing);

  // 站点禁用状态：根据当前页面 hostname 检查是否在黑名单中
  const [disabledList] = useWXTStorage(disabledSites, [] as string[]);

  const siteDisabled = useMemo(() => {
    const host = window.location.hostname;
    return disabledList?.includes(host) ?? false;
  }, [disabledList]);

  // Reset suggestion when caret changes
  useEffect(() => {
    if (caretInfo) {
      setSuggestion(null);
    }
  }, [caretInfo]);

  // Update suggestion when suggestion client emits a new suggestion
  useEffect(() => {
    const subscription = suggestionClient.suggestionObservable
      .pipe(
        map((s) => s.data),
        filter((s) => s.type === "text-suggestion"),
        map((s) => s.data as string),
      )
      .subscribe((text) => {
        if (siteDisabled) {
          return;
        }
        console.log("[loom] suggestion", text);
        setSuggestion(text);
      });

    return () => {
      subscription.unsubscribe();
    };
  }, [siteDisabled]);

  const atEnd = useMemo(() => {
    if (!caretInfo) return false;
    return isAtEnd(caretInfo);
  }, [caretInfo]);

  const showInline = show && atEnd;
  const showBubble = show && !atEnd;

  // Update last target element reference
  useEffect(() => {
    if (caretInfo?.element) {
      lastTargetEl.current = caretInfo.element as HTMLElement;
    }
  }, [caretInfo]);

  const handleSuggestionAccepted = (_text: string) => {
    setSuggestion(null);
  };

  useKeyboardListener(
    "keydown",
    (e) => {
      if (!show) {
        return;
      }
      if (e.key === "Tab" && lastTargetEl.current && suggestion) {
        e.preventDefault();
        e.stopImmediatePropagation();
        insertSuggestionAtCaret(lastTargetEl.current, suggestion);
        setSuggestion(null);
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        setSuggestion(null);
      }
    },
    {
      capture: true,
    },
  );

  return (
    <>
      <GhostTextInline
        suggestion={suggestion}
        caretInfo={caretInfo ?? null}
        show={showInline}
        onSuggestionAccepted={handleSuggestionAccepted}
      />
      <GhostTextBubble
        suggestion={suggestion}
        caretInfo={caretInfo ?? null}
        show={showBubble}
      />
    </>
  );
}
