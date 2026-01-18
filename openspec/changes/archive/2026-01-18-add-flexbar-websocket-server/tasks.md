# Tasks: Add WebSocket Server to Flexbar Plugin

## 1. Dependencies
- [x] 1.1 Add `ws` library to package.json dependencies
- [x] 1.2 Run `npm install` to install dependencies

## 2. WebSocket Server Module
- [x] 2.1 Create `src/modules/websocket-server.js`
- [x] 2.2 Implement WebSocket server initialization on port 7788
- [x] 2.3 Implement connection event handling (client connect/disconnect)
- [x] 2.4 Implement message receiving and parsing
- [x] 2.5 Implement message sending to clients
- [x] 2.6 Add error handling for port conflicts and connection errors
- [x] 2.7 Add logging for connection events and messages

## 3. Suggestion Manager Module
- [x] 3.1 Create `src/modules/suggestion-manager.js`
- [x] 3.2 Implement suggestion state storage
- [x] 3.3 Implement `updateSuggestions()` method to handle incoming suggestions
- [x] 3.4 Implement `clearSuggestions()` method for disconnection cleanup
- [x] 3.5 Implement `getSuggestions()` method to query current state

## 4. Connection Status Module
- [x] 4.1 Create `src/modules/connection-status.js`
- [x] 4.2 Implement connection state tracking (connected/disconnected count)
- [x] 4.3 Implement `isConnected()` method
- [x] 4.4 Implement status change callbacks
- [x] 4.5 Emit events when connection status changes

## 5. Plugin Integration
- [x] 5.1 Update `src/plugin.js` to import WebSocket server module
- [x] 5.2 Initialize WebSocket server on plugin start
- [x] 5.3 Handle `suggestions_update` message type and update suggestion manager
- [x] 5.4 Handle `status_update` message type
- [x] 5.5 Update connection status display on Flexbar device
- [x] 5.6 Handle user clicks on suggestion keys (via `plugin.data` event)
- [x] 5.7 Send `suggestion_clicked` message via WebSocket when user clicks
- [x] 5.8 Clean up WebSocket server on plugin shutdown

## 6. Flexbar UI Updates
- [x] 6.1 Add connection status indicator key rendering in `plugin.alive` handler
- [x] 6.2 Update status indicator color based on connection state (green=connected, red=disconnected)
- [x] 6.3 Add placeholder for suggestion keys (to be implemented in future change)

## 7. Configuration
- [x] 7.1 Add default configuration for WebSocket port (7788)
- [x] 7.2 Add configuration for maximum connections
- [x] 7.3 Add log level configuration

## 8. Testing and Validation
- [x] 8.1 Test WebSocket server starts successfully
- [x] 8.2 Test connection/disconnection events
- [x] 8.3 Test message receiving and validation
- [x] 8.4 Test multiple client connections
- [x] 8.5 Test error handling for invalid messages
- [x] 8.6 Test port conflict error handling
- [x] 8.7 Validate with `npm run plugin:validate`

## 9. Documentation
- [x] 9.1 Update README.md with WebSocket server documentation
- [x] 9.2 Document message protocol format
- [x] 9.3 Document connection requirements (port 7788)
- [x] 9.4 Add troubleshooting section for common issues
