## ADDED Requirements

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

## MODIFIED Requirements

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
