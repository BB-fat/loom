import { useKeyboardListener } from "@/hooks/keyboard";
import { useRef, useState, useEffect, useMemo, useCallback } from "react";
import tabBehaviorTracker from "@/content/tab-behavior";
import { useObservable } from "@/hooks/observable";
import { filter, map } from "rxjs";
import { disabledSites } from "@/lib/storage";
import useWXTStorage from "@/hooks/use-wxt-storage";
import { isAtEnd, insertSuggestionAtCaret } from "./utils";
import GhostTextInline from "./GhostText";
import GhostTextBubble from "./TextBubble";
import { onMessageObservable, sendMessage } from "@/lib/message";
import supabase from "@/lib/supabase";
import { Suggestion, Behavior } from "@loom/shared";
import uuid from "@/lib/uuid";
import { isExtensionInternalPage } from "@/lib/extension-page-detection";

export default function Hint() {
  const lastTargetEl = useRef<HTMLElement | null>(null);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);

  const caretInfo = useObservable(tabBehaviorTracker.caretObservable);

  const show = !!(suggestion && caretInfo?.element && !caretInfo.isComposing);

  // 站点禁用状态：根据当前页面 hostname 检查是否在黑名单中
  const [disabledList] = useWXTStorage(disabledSites, [] as string[]);

  const siteDisabled = useMemo(() => {
    if (isExtensionInternalPage()) {
      return true;
    }

    // 原有的站点禁用逻辑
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
    const subscription = onMessageObservable("dispatchSuggestion")
      .pipe(
        map((s) => s.data),
        filter((s) => s.type === "text-suggestion"),
      )
      .subscribe((suggestion) => {
        if (siteDisabled) {
          return;
        }
        console.log("[loom] suggestion", suggestion);
        setSuggestion(suggestion);

        supabase
          .from("suggestions")
          .update({
            status: "displayed",
            displayed_at: new Date(),
          })
          .eq("id", suggestion.id)
          .select()
          .then(({ error }) => {
            if (error) {
              console.error("[loom] failed to update suggestion status", error);
            }
          });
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
    useCallback(
      async (e) => {
        if (!show) {
          return;
        }
        if (e.key === "Tab" && lastTargetEl.current && suggestion) {
          e.preventDefault();
          e.stopImmediatePropagation();
          console.log("[loom] accepting suggestion", suggestion);
          insertSuggestionAtCaret(lastTargetEl.current, suggestion.data);
          setSuggestion(null);

          // 上报接受建议事件
          const acceptBehavior: Behavior = {
            id: uuid(),
            type: "suggestion-event",
            data: {
              operation: "accepted",
              suggestion,
            },
          };
          sendMessage("dispatchBehavior", acceptBehavior);

          const { error } = await supabase
            .from("suggestions")
            .update({
              status: "accepted",
              accepted_at: new Date(),
            })
            .eq("id", suggestion?.id)
            .select();
          if (error) {
            console.error("[loom] failed to update suggestion status", error);
          }
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopImmediatePropagation();
          setSuggestion(null);

          // 上报拒绝建议事件
          const rejectBehavior: Behavior = {
            id: uuid(),
            type: "suggestion-event",
            data: {
              operation: "rejected",
              suggestion,
            },
          };
          sendMessage("dispatchBehavior", rejectBehavior);

          const { error } = await supabase
            .from("suggestions")
            .update({
              status: "rejected",
              rejected_at: new Date(),
            })
            .eq("id", suggestion?.id)
            .select();
          if (error) {
            console.error("[loom] failed to update suggestion status", error);
          }
        }
      },
      [show, suggestion],
    ),
    {
      capture: true,
    },
  );

  return (
    <>
      <GhostTextInline
        suggestion={suggestion?.data ?? null}
        caretInfo={caretInfo ?? null}
        show={showInline}
        onSuggestionAccepted={handleSuggestionAccepted}
      />
      <GhostTextBubble
        suggestion={suggestion?.data ?? null}
        caretInfo={caretInfo ?? null}
        show={showBubble}
      />
    </>
  );
}
