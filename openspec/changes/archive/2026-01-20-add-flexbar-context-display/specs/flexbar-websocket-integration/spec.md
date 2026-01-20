## MODIFIED Requirements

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
