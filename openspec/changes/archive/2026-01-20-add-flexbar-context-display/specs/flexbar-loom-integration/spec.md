## MODIFIED Requirements

### Requirement: Suggestion Synchronization
The Loom browser extension SHALL synchronize suggestions and cursor context to the Flexbar plugin via WebSocket.

#### Scenario: Send suggestion after generation
- **WHEN** the LoomAgent generates new suggestions
- **AND** Flexbar integration is enabled
- **AND** suggestion display is enabled
- **THEN** the FlexbarClient SHALL send a `suggestions_update` message
- **AND** the message SHALL include the suggestions array
- **AND** the message SHALL include `contextText` containing the last ~10 characters before the cursor

#### Scenario: Multiple suggestions generated
- **WHEN** multiple suggestions are generated
- **THEN** all suggestions SHALL be sent to Flexbar
- **AND** the context text SHALL be included once in the message

#### Scenario: Send when not connected
- **WHEN** suggestions are generated
- **AND** Flexbar is not connected
- **THEN** suggestions SHALL be cached for later sync
- **AND** the context text SHALL also be cached with the suggestions
