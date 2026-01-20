## 1. Storage Configuration

- [x] 1.1 Add `flexbarSuggestionEnabled` storage item in `src/lib/storage.ts`
  - Define as `storage.defineItem<boolean>("local:flexbarSuggestionEnabled", { fallback: true })`
  - Default to `true` so suggestions are enabled when user first connects
- [x] 1.2 Remove unused `flexbarEnabled` storage item

## 2. Message Protocol Update

- [x] 2.1 Update `FlexbarStatus` interface in `src/lib/message.ts`
  - Remove `enabled` field (client always connects)
  - Keep `connected` and `suggestionEnabled` fields
  - Result: `{ connected: boolean, suggestionEnabled: boolean }`

## 3. Background Script Changes

- [x] 3.1 Update `src/background/flexbar-client.ts` to always connect
  - Remove `enabled` flag and related logic
  - Always auto-connect on startup
  - Always schedule reconnect on disconnect
  - Keep `suggestionEnabled` for controlling suggestion display
  - Update `getStatus()` to only return `{ connected, suggestionEnabled }`

- [x] 3.2 Keep `src/background/loom-agent/index.ts` gating logic
  - Uses `shouldSendSuggestions()` which checks both connected AND suggestionEnabled

## 4. Popup UI Changes

- [x] 4.1 Simplify FlexBar section to single toggle
  - Label: "在 FlexBar 上显示建议"
  - Subtitle: "已连接"
  - Single toggle controls `flexbarSuggestionEnabled`
  - Section only visible when `flexbarStatus.connected === true`
  - Remove old "Flexbar 集成" and "AI 建议" dual toggles

- [x] 4.2 Remove unused imports
  - Remove `flexbarEnabled` import from popup

## 5. Verification

- [ ] 5.1 Manual testing scenarios
  - FlexBar plugin not running → FlexBar section hidden in popup
  - FlexBar connected, toggle OFF → FlexBar section visible, no suggestions on device
  - FlexBar connected, toggle ON → FlexBar section visible, suggestions appear on device
  - Toggle OFF while connected → suggestions stop appearing on device
  - Disconnect FlexBar → FlexBar section hides from popup
