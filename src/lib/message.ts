import {
  defineExtensionMessaging,
  ExtensionMessage,
  Message,
} from "@webext-core/messaging";
import { Observable } from "rxjs";
import { Behavior } from "@loom/shared";
import { Suggestion } from "@loom/shared";

// Flexbar connection status
export interface FlexbarStatus {
  connected: boolean;
  suggestionEnabled: boolean;
}

interface ProtocolMap {
  dispatchBehavior: (behavior: Behavior) => void;

  dispatchSuggestion: (suggestion: Suggestion) => void;

  getClipboardText: () => string | undefined;

  // Developer mode messages
  toggleDevMode: () => boolean;
  getDevModeStatus: () => boolean;

  // Case viewer messages
  openCaseViewer: () => void;

  // Flexbar integration messages
  getFlexbarStatus: () => FlexbarStatus;
  acceptSuggestion: (suggestion: Suggestion) => void;
  clearFlexbarSuggestions: () => void;
}

export const { sendMessage, onMessage } =
  defineExtensionMessaging<ProtocolMap>();

export type ExtMessage<T extends keyof ProtocolMap> = Message<ProtocolMap, T> &
  ExtensionMessage;

export const onMessageObservable = <T extends keyof ProtocolMap>(type: T) => {
  return new Observable<ExtMessage<T>>((subscriber) => {
    const removeListener = onMessage(type, (message) => {
      subscriber.next(message);
    });

    return () => {
      removeListener();
    };
  });
};
