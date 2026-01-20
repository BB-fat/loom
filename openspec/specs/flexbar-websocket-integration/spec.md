# flexbar-websocket-integration Specification

## Purpose
TBD - created by archiving change add-flexbar-websocket-server. Update Purpose after archive.
## Requirements
### Requirement: WebSocket Server Initialization
The Flexbar plugin SHALL initialize a WebSocket server on localhost port 7788 when the plugin starts.

#### Scenario: Server starts successfully
- **WHEN** the plugin starts
- **THEN** a WebSocket server is listening on `ws://localhost:7788`

#### Scenario: Port already in use
- **WHEN** port 7788 is already occupied
- **THEN** the plugin SHALL log an error with a helpful message indicating the port conflict

### Requirement: Client Connection Management
The plugin SHALL accept and manage multiple WebSocket client connections from Loom browser extensions.

#### Scenario: Client connects successfully
- **WHEN** a WebSocket client connects to `ws://localhost:7788`
- **THEN** the plugin SHALL accept the connection and add it to the active connections list
- **AND** the connection status indicator on Flexbar SHALL update to "connected" state

#### Scenario: Client disconnects
- **WHEN** a connected WebSocket client disconnects
- **THEN** the plugin SHALL remove the connection from the active connections list
- **AND** if no clients remain connected, the connection status indicator SHALL update to "disconnected" state
- **AND** displayed suggestions SHALL be cleared from the Flexbar device

#### Scenario: Multiple clients connect
- **WHEN** multiple WebSocket clients connect simultaneously
- **THEN** the plugin SHALL maintain all connections in the connections list
- **AND** all connected clients SHALL receive broadcast messages

### Requirement: Message Protocol - Receiving
The plugin SHALL receive and parse messages from connected Loom extension clients.

#### Scenario: Receive suggestions_update message
- **WHEN** the plugin receives a valid `suggestions_update` message
- **THEN** the plugin SHALL extract the suggestions array from the message data
- **AND** the plugin SHALL extract the optional `contextText` field from the message data
- **AND** the plugin SHALL update the suggestion manager with the new suggestions
- **AND** the plugin SHALL update the context display with the new context text

#### Scenario: Receive status_update message
- **WHEN** the plugin receives a valid `status_update` message
- **THEN** the plugin SHALL log the status information
- **AND** the plugin SHALL update the connection status display if needed

#### Scenario: Receive invalid message format
- **WHEN** the plugin receives a message that is not valid JSON
- **THEN** the plugin SHALL log a warning
- **AND** the plugin SHALL not crash or disconnect

#### Scenario: Receive unknown message type
- **WHEN** the plugin receives a message with an unrecognized type
- **THEN** the plugin SHALL log a warning
- **AND** the plugin SHALL ignore the message

### Requirement: Message Protocol - Sending
The plugin SHALL send JSON messages to WebSocket clients when user interactions occur on the Flexbar device.

#### Scenario: User clicks suggestion key
- **WHEN** a user presses a suggestion key on the Flexbar device
- **THEN** the plugin SHALL send a message with type "suggestion_clicked"
- **AND** the message data SHALL contain the suggestionId
- **AND** the message SHALL be sent to all connected WebSocket clients

#### Scenario: Send message when no clients connected
- **WHEN** the plugin attempts to send a message
- **AND** no WebSocket clients are connected
- **THEN** the plugin SHALL log a debug message indicating no clients are connected
- **AND** the plugin SHALL not throw an error

### Requirement: Suggestion State Synchronization
The plugin SHALL maintain synchronized suggestion state between the Loom extension and Flexbar device display.

#### Scenario: Suggestions updated from Loom
- **WHEN** the plugin receives a suggestions_update message
- **THEN** the suggestion manager SHALL store the complete suggestion list
- **AND** the suggestion state SHALL replace any previous suggestion state

#### Scenario: Clear suggestions on disconnect
- **WHEN** the last WebSocket client disconnects
- **THEN** the suggestion manager SHALL clear all stored suggestions
- **AND** any displayed suggestions on the Flexbar device SHALL be removed

### Requirement: Connection Status Display
The plugin SHALL display connection status on the Flexbar device to provide visual feedback to users.

#### Scenario: Show connected status
- **WHEN** at least one WebSocket client is connected
- **THEN** the connection status indicator key on Flexbar SHALL display "Connected"
- **AND** the indicator SHALL use a green color

#### Scenario: Show disconnected status
- **WHEN** no WebSocket clients are connected
- **THEN** the connection status indicator key on Flexbar SHALL display "Disconnected"
- **AND** the indicator SHALL use a red color

### Requirement: WebSocket Server Lifecycle
The plugin SHALL properly manage the WebSocket server lifecycle in coordination with the Flexbar plugin lifecycle.

#### Scenario: Plugin shutdown
- **WHEN** the plugin is shutting down or being stopped
- **THEN** the plugin SHALL close all active WebSocket connections gracefully
- **AND** the plugin SHALL stop the WebSocket server
- **AND** the plugin SHALL release port 7788

#### Scenario: Server error handling
- **WHEN** the WebSocket server encounters an error
- **THEN** the plugin SHALL log the error with sufficient detail for debugging
- **AND** the plugin SHALL attempt to continue running if possible

### Requirement: Message Validation
The plugin SHALL validate all incoming WebSocket messages before processing to ensure security and stability.

#### Scenario: Validate message structure
- **WHEN** the plugin receives a WebSocket message
- **THEN** the plugin SHALL verify the message is valid JSON
- **AND** the plugin SHALL verify the message has a "type" field
- **AND** the plugin SHALL verify the message has a "data" field for message types that require it

#### Scenario: Reject oversized messages
- **WHEN** the plugin receives a message larger than 1MB
- **THEN** the plugin SHALL reject the message
- **AND** the plugin SHALL log a warning about oversized message

