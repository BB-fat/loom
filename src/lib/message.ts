import { defineExtensionMessaging } from "@webext-core/messaging";
import Behavior from "./behavior";
import Suggestion from "./suggestion";

interface ProtocolMap {
  dispatchBehaviors: (behaviors: Behavior[]) => void;

  dispatchSuggestions: (suggestions: Suggestion[]) => void;
}

export const { sendMessage, onMessage } =
  defineExtensionMessaging<ProtocolMap>();
