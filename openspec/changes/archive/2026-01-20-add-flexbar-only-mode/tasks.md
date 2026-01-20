## 1. Storage Configuration

- [x] 1.1 Add `flexbarOnlyMode` storage item in `src/lib/storage.ts`
  - Define as `storage.defineItem<boolean>("local:flexbarOnlyMode", { fallback: false })`

## 2. Background Script Changes

- [x] 2.1 Update `src/background/loom-agent/index.ts` to conditionally dispatch suggestions
  - Import `flexbarOnlyMode` from storage
  - Check `flexbarOnlyMode` value before calling `sendSuggestion()` to content script
  - When `flexbarOnlyMode` is true, skip sending to content script but still send to Flexbar

## 3. Popup UI Changes

- [x] 3.1 Update `src/popup/App.tsx` to add FlexBar only mode toggle
  - Add `useWXTStorage` hook for `flexbarOnlyMode`
  - Render toggle only when `flexbarSuggestionToggle` is true
  - Add subtitle text "启用后，建议仅在 FlexBar 上显示"
  - Use consistent Switch styling with brand gradient

- [x] 3.2 Add auto-disable logic when FlexBar suggestion is disabled
  - When `flexbarSuggestionToggle` changes to false, set `flexbarOnlyMode` to false

## 4. Content Script Consideration

- [x] 4.1 Verify content script behavior when no suggestions are dispatched
  - The content script should naturally not display anything when it doesn't receive `dispatchSuggestion` messages
  - No changes needed if background script correctly gates the dispatch

## 5. Verification

- [x] 5.1 TypeScript compilation passes
- [ ] 5.2 Manual testing (user to verify)
  - Enable FlexBar integration → verify FlexBar only toggle appears
  - Enable FlexBar only mode → verify suggestions only appear on FlexBar
  - Disable FlexBar only mode → verify suggestions appear in both places
  - Disable FlexBar integration → verify FlexBar only toggle hides and resets
  - Click suggestion on FlexBar → verify text insertion works in both modes
