# Change: Add Context Display Component to Flexbar

## Why

Users currently see AI suggestions on the Flexbar device but lack context about what text preceded the cursor. Displaying ~10 characters of preceding text (前文) helps users understand the context of suggestions without looking at their screen, improving the Flexbar-only workflow experience.

## What Changes

- Add a new "Context Display" key type (`com.bbfat.loomflexbarplugin.context`) to show preceding text
- Extend the WebSocket protocol to include `contextText` (beforeCursor text) in `suggestions_update` messages
- Implement context text rendering in the FlexbarRenderer module
- Update Loom browser extension's FlexbarClient to send context along with suggestions

## Impact

- Affected specs: `flexbar-ui-rendering`, `flexbar-websocket-integration`, `flexbar-loom-integration`
- Affected code:
  - `packages/LoomFlexbarPlugin/src/plugin.js` - Handle new context key CID
  - `packages/LoomFlexbarPlugin/src/modules/flexbar-renderer.js` - Render context text
  - `packages/LoomFlexbarPlugin/com.bbfat.loomflexbarplugin.plugin/manifest.json` - Add context key definition
  - `src/background/flexbar-client.ts` - Include contextText in WebSocket messages
  - `src/background/loom-agent.ts` - Pass context to FlexbarClient when sending suggestions
