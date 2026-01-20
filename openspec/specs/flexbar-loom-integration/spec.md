# flexbar-loom-integration Specification

## Purpose
TBD - created by archiving change add-loom-flexbar-client. Update Purpose after archive.
## Requirements
### Requirement: WebSocket Client Initialization
The Loom extension background script SHALL initialize a WebSocket client that connects to the Flexbar plugin server when Flexbar integration is enabled.

#### Scenario: Connection succeeds
- **WHEN** Flexbar integration is enabled in settings
- **AND** the Flexbar plugin WebSocket server is running on `ws://localhost:7788`
- **THEN** the WebSocket client SHALL successfully connect
- **AND** the connection status SHALL be set to "connected"

#### Scenario: Connection fails
- **WHEN** Flexbar integration is enabled
- **AND** the WebSocket server is not available
- **THEN** the client SHALL log a connection error
- **AND** the client SHALL initiate automatic reconnection with exponential backoff

#### Scenario: Integration disabled
- **WHEN** Flexbar integration is disabled in settings
- **THEN** the WebSocket client SHALL not attempt to connect
- **AND** any existing connection SHALL be closed gracefully

### Requirement: Suggestion Synchronization
The Loom extension SHALL send generated suggestions to the Flexbar device via WebSocket when a suggestion is generated.

#### Scenario: Send suggestion after generation
- **WHEN** LoomAgent generates a suggestion successfully
- **AND** Flexbar integration is enabled
- **AND** WebSocket connection is established
- **THEN** the client SHALL send a `suggestions_update` message to Flexbar
- **AND** the message SHALL contain the suggestion text and metadata

#### Scenario: Multiple suggestions generated
- **WHEN** LoomAgent generates multiple suggestions
- **THEN** the client SHALL send all suggestions in a single message
- **AND** the suggestions array SHALL be ordered by priority

#### Scenario: Send when not connected
- **WHEN** a suggestion is generated
- **AND** the WebSocket connection is not established
- **THEN** the client SHALL log a debug message
- **AND** the client SHALL not throw an error
- **AND** the suggestion SHALL still be sent to the content script normally

### Requirement: Click Event Handling
The Loom extension SHALL receive and process suggestion click events from the Flexbar device and execute the corresponding text input action.

#### Scenario: User clicks suggestion on Flexbar
- **WHEN** the client receives a `suggestion_clicked` message from Flexbar
- **AND** the message contains a valid suggestionId
- **THEN** the client SHALL look up the corresponding suggestion text
- **AND** the client SHALL send an `acceptSuggestion` message to the active tab's content script
- **AND** the content script SHALL insert the suggestion text at the cursor position

#### Scenario: Click event with invalid suggestionId
- **WHEN** the client receives a `suggestion_clicked` message
- **AND** the suggestionId does not match any known suggestion
- **THEN** the client SHALL log a warning
- **AND** the client SHALL not attempt to insert text

#### Scenario: Click event with no active tab
- **WHEN** the client receives a `suggestion_clicked` message
- **AND** there is no active browser tab
- **THEN** the client SHALL log a warning
- **AND** the client SHALL not throw an error

### Requirement: Connection Status Management
The Loom extension SHALL maintain and expose the WebSocket connection status along with the suggestion enabled state for UI display and monitoring.

#### Scenario: Status changes to connected
- **WHEN** the WebSocket connection is successfully established
- **THEN** the connection status SHALL be updated to "connected"
- **AND** the status SHALL be accessible to the popup UI

#### Scenario: Status changes to disconnected
- **WHEN** the WebSocket connection is closed or lost
- **THEN** the connection status SHALL be updated to "disconnected"
- **AND** the popup UI SHALL reflect the disconnected state

#### Scenario: Status query from popup
- **WHEN** the popup UI requests the current connection status
- **THEN** the client SHALL return the current connection status
- **AND** the client SHALL return the current suggestion enabled state
- **AND** the status object SHALL contain `{ enabled, connected, suggestionEnabled }`

### Requirement: Automatic Reconnection
The Loom extension SHALL automatically attempt to reconnect to the Flexbar server when the connection is lost, using exponential backoff strategy.

#### Scenario: Reconnect after connection loss
- **WHEN** the WebSocket connection is lost
- **AND** Flexbar integration is still enabled
- **THEN** the client SHALL wait for the initial reconnect delay (1 second)
- **AND** the client SHALL attempt to reconnect
- **AND** if reconnection fails, the delay SHALL double (up to 30 seconds maximum)

#### Scenario: Successful reconnection
- **WHEN** a reconnection attempt succeeds
- **THEN** the reconnection delay SHALL be reset to initial value
- **AND** the client SHALL send the current suggestion state to Flexbar

#### Scenario: Stop reconnection on disable
- **WHEN** Flexbar integration is disabled during reconnection attempts
- **THEN** all reconnection attempts SHALL be cancelled
- **AND** the connection SHALL remain closed

### Requirement: Message Validation
The Loom extension SHALL validate all incoming WebSocket messages from the Flexbar device to ensure security and stability.

#### Scenario: Valid message received
- **WHEN** the client receives a WebSocket message
- **AND** the message is valid JSON
- **AND** the message has a valid "type" field
- **THEN** the client SHALL process the message according to its type

#### Scenario: Invalid JSON received
- **WHEN** the client receives a message that is not valid JSON
- **THEN** the client SHALL log a warning
- **AND** the client SHALL ignore the message
- **AND** the connection SHALL remain active

#### Scenario: Unknown message type
- **WHEN** the client receives a message with an unrecognized type
- **THEN** the client SHALL log a warning with the unknown type
- **AND** the client SHALL ignore the message

### Requirement: Configuration Storage
The Loom extension SHALL persist Flexbar integration settings using browser storage API.

#### Scenario: Enable Flexbar integration
- **WHEN** the user enables Flexbar integration in popup settings
- **THEN** the setting SHALL be stored persistently
- **AND** the WebSocket client SHALL initiate connection

#### Scenario: Disable Flexbar integration
- **WHEN** the user disables Flexbar integration in popup settings
- **THEN** the setting SHALL be stored persistently
- **AND** the WebSocket client SHALL close the connection

#### Scenario: Load settings on startup
- **WHEN** the extension background script initializes
- **THEN** the client SHALL load the Flexbar integration setting
- **AND** if enabled, the client SHALL attempt to connect automatically

### Requirement: Error Handling
The Loom extension SHALL handle WebSocket errors gracefully without affecting core extension functionality.

#### Scenario: Connection error
- **WHEN** a WebSocket connection error occurs
- **THEN** the error SHALL be logged with sufficient detail for debugging
- **AND** the suggestion generation and display in browser SHALL continue to work normally

#### Scenario: Message send error
- **WHEN** sending a message to Flexbar fails
- **THEN** the error SHALL be logged
- **AND** the core suggestion flow SHALL not be interrupted

#### Scenario: Unexpected WebSocket closure
- **WHEN** the WebSocket connection closes unexpectedly
- **THEN** the client SHALL log the closure event
- **AND** the client SHALL initiate automatic reconnection

### Requirement: Suggestion Toggle State
The Loom extension SHALL maintain a separate "suggestion enabled" toggle state for FlexBar integration that controls whether AI suggestions are displayed on the FlexBar device.

#### Scenario: Default suggestion enabled state
- **WHEN** the user first enables FlexBar integration
- **THEN** the suggestion enabled state SHALL default to true
- **AND** AI suggestions SHALL be sent to FlexBar when connected

#### Scenario: User disables suggestion display
- **WHEN** the user toggles off the suggestion enabled switch
- **AND** FlexBar is connected
- **THEN** the suggestion enabled state SHALL be set to false
- **AND** no new AI suggestions SHALL be sent to FlexBar
- **AND** the setting SHALL be persisted in browser storage

#### Scenario: User enables suggestion display
- **WHEN** the user toggles on the suggestion enabled switch
- **AND** FlexBar is connected
- **THEN** the suggestion enabled state SHALL be set to true
- **AND** AI suggestions SHALL resume being sent to FlexBar

### Requirement: Conditional Suggestion Sending
The Loom extension SHALL only send AI suggestions to the FlexBar device when both the WebSocket connection is established AND the suggestion toggle is enabled.

#### Scenario: Send suggestions when fully enabled
- **WHEN** FlexBar WebSocket connection is established
- **AND** the suggestion toggle is enabled
- **AND** LoomAgent generates a new suggestion
- **THEN** the suggestion SHALL be sent to FlexBar

#### Scenario: Block suggestions when toggle disabled
- **WHEN** FlexBar WebSocket connection is established
- **AND** the suggestion toggle is disabled
- **AND** LoomAgent generates a new suggestion
- **THEN** the suggestion SHALL NOT be sent to FlexBar
- **AND** the suggestion SHALL still be cached for potential future sending

#### Scenario: Block suggestions when disconnected
- **WHEN** FlexBar WebSocket connection is not established
- **AND** LoomAgent generates a new suggestion
- **THEN** the suggestion SHALL be cached locally
- **AND** the suggestion SHALL NOT be sent until connection is restored and toggle is enabled

### Requirement: FlexBar Only Display Mode
The Loom extension SHALL support a "FlexBar Only" mode that, when enabled, sends suggestions exclusively to the FlexBar device without displaying ghost text or bubble overlays in the browser.

#### Scenario: FlexBar only mode enabled
- **WHEN** FlexBar integration is enabled
- **AND** FlexBar only mode is enabled
- **AND** a suggestion is generated
- **THEN** the suggestion SHALL be sent to the FlexBar device
- **AND** the suggestion SHALL NOT be displayed as ghost text in the browser
- **AND** the suggestion SHALL NOT be displayed as a bubble overlay in the browser

#### Scenario: FlexBar only mode disabled (default behavior)
- **WHEN** FlexBar integration is enabled
- **AND** FlexBar only mode is disabled
- **AND** a suggestion is generated
- **THEN** the suggestion SHALL be sent to both the FlexBar device and the browser content script
- **AND** the suggestion SHALL be displayed as ghost text or bubble in the browser

#### Scenario: Accept suggestion via FlexBar click in FlexBar only mode
- **WHEN** FlexBar only mode is enabled
- **AND** user clicks a suggestion on the FlexBar device
- **THEN** the suggestion text SHALL be inserted at the cursor position in the browser
- **AND** the behavior SHALL be identical to accepting a suggestion in normal mode

#### Scenario: FlexBar only mode setting persistence
- **WHEN** user enables or disables FlexBar only mode
- **THEN** the setting SHALL be persisted in browser storage
- **AND** the setting SHALL be restored when the extension restarts

#### Scenario: FlexBar only mode requires FlexBar integration
- **WHEN** FlexBar integration is disabled
- **THEN** FlexBar only mode SHALL be automatically disabled
- **AND** FlexBar only mode toggle SHALL NOT be visible in the popup UI

