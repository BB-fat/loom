# Design: WebSocket Server for Flexbar Plugin

## Context
The LoomFlexbarPlugin is a Flexbar device plugin that displays AI suggestions from Loom on a physical Flexbar device. Currently, the plugin only has a basic counter example. To enable real-time communication with the Loom browser extension, we need to implement a WebSocket server that:
- Accepts connections from the Loom browser extension
- Receives suggestion updates from Loom
- Sends user click events to Loom
- Maintains connection status

**Stakeholders**: Flexbar users, Loom extension users, plugin developers

**Constraints**:
- Must use Flex SDK (`@eniac/flexdesigner`) for device interaction
- WebSocket server must run on localhost only for security
- Plugin runs in Node.js environment
- Must integrate with Flexbar plugin lifecycle events

## Goals / Non-Goals

**Goals**:
- Create a reliable WebSocket server that accepts multiple client connections
- Implement message protocol for suggestions and clicks as defined in Design.md
- Display connection status on Flexbar device
- Synchronize suggestion state from Loom to Flexbar
- Handle graceful connection/disconnection

**Non-Goals**:
- Implementing the Loom browser extension WebSocket client (separate change)
- Implementing suggestion rendering UI on Flexbar (future enhancement)
- Remote WebSocket connections (localhost only for security)
- Encrypted WebSocket (wss://) - not needed for localhost

## Decisions

### Decision 1: Use `ws` library for WebSocket server
**Why**: 
- Industry-standard Node.js WebSocket library
- Lightweight and reliable
- Well-documented and actively maintained
- Supports multiple simultaneous connections

**Alternatives considered**:
- `socket.io`: Too heavyweight, includes unnecessary features
- Native WebSocket API: Not available in Node.js without library
- HTTP polling: Not real-time, inefficient

### Decision 2: Plugin as WebSocket Server, Extension as Client
**Why**:
- Flexbar plugin runs as persistent process on local machine
- Browser extensions have network access to localhost
- Server-client model fits the architecture (device waits for browser)
- Allows multiple browser instances to connect to same device

**Alternatives considered**:
- Extension as server: Browser extensions have limitations on running servers
- P2P connection: Unnecessarily complex for localhost communication

### Decision 3: Message Protocol Format
Use JSON messages with `type` and `data` fields:

```json
{
  "type": "suggestions_update" | "status_update" | "suggestion_clicked",
  "data": { ... }
}
```

**Why**:
- Simple to parse and validate
- Extensible for future message types
- Human-readable for debugging
- Standard pattern in WebSocket applications

### Decision 4: Modular Architecture
Separate concerns into modules:
- `websocket-server.js`: WebSocket lifecycle and connection management
- `suggestion-manager.js`: Suggestion state synchronization
- `connection-status.js`: Connection state tracking

**Why**:
- Easier to test individual components
- Clear separation of concerns
- Reusable modules for future features
- Follows plugin architecture from Design.md

### Decision 5: Connection Status Display
Add a status indicator key on Flexbar showing connected/disconnected state.

**Why**:
- Users need visual feedback about connection status
- Helps debugging connection issues
- Non-intrusive status indicator

## Risks / Trade-offs

### Risk 1: Port 7788 already in use
**Mitigation**: 
- Document port requirements clearly
- Add error handling for port conflicts with helpful error messages
- Consider making port configurable in future

### Risk 2: WebSocket connection drops
**Mitigation**:
- Implement connection state tracking
- Clear displayed suggestions on disconnect
- Client (extension) should implement reconnection logic
- Log connection events for debugging

### Risk 3: Message ordering and synchronization
**Mitigation**:
- Use complete state updates (full suggestion list) rather than deltas
- Timestamp messages for debugging
- Validate message format before processing

### Risk 4: Multiple clients connecting
**Trade-off**: Currently supports multiple clients (multiple browser instances). All clients receive all messages. This is acceptable for initial implementation.
**Future**: May need client identification and filtering if needed.

## Implementation Notes

### WebSocket Server Lifecycle
1. Plugin starts → Initialize WebSocket server on port 7788
2. Server listens for connections
3. Client connects → Add to connections list, update status
4. Receive messages → Process and update Flexbar display
5. Client disconnects → Remove from list, update status, clear suggestions
6. Plugin stops → Close all connections, shutdown server

### Message Flow
**Loom → Flexbar** (Receive):
- `suggestions_update`: Update suggestion list on device
- `status_update`: Update Loom connection metadata

**Flexbar → Loom** (Send):
- `suggestion_clicked`: User clicked a suggestion key

### Integration with Flex SDK
Use Flex SDK events:
- `plugin.alive`: Initialize keys when device connects
- `plugin.data`: Handle user key presses, send click events via WebSocket

### Error Handling
- Validate all incoming messages (check type and data fields)
- Handle malformed JSON gracefully
- Log errors without crashing plugin
- Return error responses for invalid messages (future enhancement)

## Migration Plan
No migration needed - this is a new feature addition.

**Installation steps**:
1. Add `ws` dependency to package.json
2. Run `npm install`
3. Build plugin with `npm run build`
4. Restart plugin with `npm run plugin:restart`

**Rollback**:
- Remove WebSocket modules
- Revert to previous plugin.js
- Remove `ws` dependency

## Open Questions
1. **Should we implement authentication/authorization for WebSocket connections?**
   - Initial answer: No, localhost-only is sufficient security for v1
   - Revisit if remote connections are needed

2. **How should we handle very rapid message updates (100+ suggestions/second)?**
   - Initial answer: Not expected in normal use, but add rate limiting if needed
   - Monitor in production

3. **Should suggestion state persist across plugin restarts?**
   - Initial answer: No, state is ephemeral and rebuilt when extension reconnects
   - May add persistence in future if requested
