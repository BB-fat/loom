## 1. Flexbar Plugin Changes

- [x] 1.1 Add context key CID constant (`com.bbfat.loomflexbarplugin.context`) to `plugin.js`
- [x] 1.2 Add context key definition in `manifest.json` with display-only configuration
- [x] 1.3 Handle context key registration in `plugin.alive` event
- [x] 1.4 Implement `renderContextText()` method in `FlexbarRenderer`
- [x] 1.5 Add context text state management (track current context text)
- [x] 1.6 Update `suggestions_update` handler to extract and render context text
- [x] 1.7 Clear context display when disconnected or no suggestions

## 2. Browser Extension Changes

- [x] 2.1 Extend `SuggestionsUpdateMessage` interface to include `contextText` field
- [x] 2.2 Update `sendSuggestions()` to accept and send `contextText` parameter
- [x] 2.3 Pass `beforeCursor` text from BrowserContext when calling `sendSuggestions()`

## 3. Validation & Testing

- [x] 3.1 Build Flexbar plugin and verify no compilation errors
- [ ] 3.2 Test context display with short text (< 10 chars)
- [ ] 3.3 Test context display with long text (truncation)
- [ ] 3.4 Test context clearing on disconnect
- [ ] 3.5 Update Design.md with context display documentation
