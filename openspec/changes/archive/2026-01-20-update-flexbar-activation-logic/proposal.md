# Change: Update FlexBar Activation Logic

## Why
Currently, the FlexBar settings section in the popup is always visible regardless of WebSocket connection status. Users cannot distinguish between "connected but disabled" and "connected and enabled" states. The logic should require both WebSocket connection AND feature toggle enabled for AI suggestions to appear on FlexBar.

## What Changes
- **Popup UI**: FlexBar settings section only renders when WebSocket connection is established
- **FlexBar Status**: Add new `suggestionEnabled` state to differentiate enabled/disabled within connected state
- **Activation Logic**: AI suggestions on FlexBar require both connection AND feature toggle enabled
- **Default State**: The "AI 建议" (AI Suggestions) toggle defaults to ON (enabled)
- **Storage**: Add new storage item `flexbarSuggestionEnabled` (default: true)

## Impact
- Affected specs: `flexbar-loom-integration`, `popup-ui`
- Affected code:
  - `src/lib/storage.ts` - Add `flexbarSuggestionEnabled` storage item
  - `src/lib/message.ts` - Extend `FlexbarStatus` interface with `suggestionEnabled`
  - `src/popup/App.tsx` - Conditionally render FlexBar section, add suggestion toggle
  - `src/background/flexbar-client.ts` - Track and expose `suggestionEnabled` state
  - `src/background/loom-agent/index.ts` - Gate suggestion sending based on both connected AND enabled
