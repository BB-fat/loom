# Change: Add WebSocket Server to Flexbar Plugin

## Why

The LoomFlexbarPlugin needs a WebSocket server to enable real-time bidirectional
communication with the Loom browser extension. This allows the Flexbar device to
display AI suggestions from Loom and send user interaction events back to the
browser extension for input execution.

## What Changes

- Add WebSocket server module to LoomFlexbarPlugin listening on
  `ws://localhost:7788`
- Implement message protocol for suggestions updates and user click events
- Add connection status management and display on Flexbar device
- Add suggestion synchronization between Loom extension and Flexbar
- Integrate WebSocket lifecycle with Flexbar plugin lifecycle
- Add `ws` library dependency for WebSocket server functionality

## Impact

- Affected specs: New capability `flexbar-websocket-integration`
- Affected code:
  - `packages/LoomFlexbarPlugin/src/plugin.js` - Main plugin file
  - `packages/LoomFlexbarPlugin/src/modules/websocket-server.js` - New WebSocket
    server module
  - `packages/LoomFlexbarPlugin/src/modules/suggestion-manager.js` - New
    suggestion state manager
  - `packages/LoomFlexbarPlugin/src/modules/connection-status.js` - New
    connection status tracker
  - `packages/LoomFlexbarPlugin/package.json` - Add `ws` dependency
- Future integration: Loom browser extension will need to implement WebSocket
  client (separate change)
