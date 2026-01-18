## ADDED Requirements

### Requirement: Suggestion List Rendering
The plugin SHALL render the suggestion list received from Loom extension on the Flexbar device using dynamic keys.

#### Scenario: Render suggestions in dynamic keys container
- **WHEN** the plugin receives a suggestions_update message with a list of suggestions
- **THEN** the plugin SHALL create dynamic keys in the suggestions container for each suggestion
- **AND** each dynamic key SHALL display the suggestion text as its title
- **AND** the number of dynamic keys SHALL match the number of suggestions (up to maximum configured limit)

#### Scenario: Render empty state when no suggestions
- **WHEN** the plugin receives an empty suggestions list
- **OR** all suggestions are cleared
- **THEN** the suggestions container SHALL display no dynamic keys
- **AND** the container SHALL show an empty state (no visual elements)

#### Scenario: Limit suggestion display count
- **WHEN** the plugin receives more suggestions than the configured maximum (default 5)
- **THEN** the plugin SHALL only render the first N suggestions (where N is the maximum)
- **AND** the plugin SHALL log a debug message indicating suggestions were truncated

#### Scenario: Update existing suggestions
- **WHEN** new suggestions are received while previous suggestions are displayed
- **THEN** the plugin SHALL clear all existing dynamic keys
- **AND** the plugin SHALL create new dynamic keys for the new suggestions
- **AND** the transition SHALL complete without visual artifacts

### Requirement: Suggestion Text Formatting
The plugin SHALL format suggestion text to fit within Flexbar key display constraints.

#### Scenario: Display full text for short suggestions
- **WHEN** a suggestion text is shorter than the maximum length (default 50 characters)
- **THEN** the plugin SHALL display the complete text without modification

#### Scenario: Truncate long suggestion text
- **WHEN** a suggestion text exceeds the maximum length
- **THEN** the plugin SHALL truncate the text to maximum length minus 3 characters
- **AND** the plugin SHALL append "..." to indicate truncation
- **AND** the truncated text SHALL preserve the beginning of the suggestion

#### Scenario: Handle special characters in text
- **WHEN** a suggestion contains special characters (newlines, tabs, emojis)
- **THEN** the plugin SHALL replace newlines and tabs with spaces
- **AND** the plugin SHALL preserve emojis if they fit within the length limit

### Requirement: Suggestion Click Interaction
The plugin SHALL provide visual feedback when a user clicks a suggestion key on the Flexbar device.

#### Scenario: Show click feedback immediately
- **WHEN** a user presses a suggestion key
- **THEN** the plugin SHALL immediately change the key's visual state to indicate "sending"
- **AND** the key SHALL display a distinct color or text (e.g., "Sending...")
- **AND** this feedback SHALL occur before sending the message to Loom extension

#### Scenario: Restore key state after click
- **WHEN** the click feedback is shown for a suggestion key
- **THEN** after 500ms the plugin SHALL restore the key to its normal visual state
- **AND** this restoration SHALL occur regardless of Loom extension response

#### Scenario: Prevent double-click during feedback
- **WHEN** a suggestion key is in "sending" feedback state
- **AND** the user clicks the same key again
- **THEN** the plugin SHALL ignore the second click
- **AND** the plugin SHALL not send duplicate messages to Loom extension

### Requirement: Connection Status Visual Display
The plugin SHALL display connection status with distinct visual styles on the Flexbar status key.

#### Scenario: Display connected status with green indicator
- **WHEN** at least one Loom extension client is connected via WebSocket
- **THEN** the status key SHALL display title "Connected"
- **AND** the status key SHALL use a green background color or green icon
- **AND** the status key SHALL update within 200ms of connection establishment

#### Scenario: Display disconnected status with red indicator
- **WHEN** no Loom extension clients are connected
- **THEN** the status key SHALL display title "Disconnected"
- **AND** the status key SHALL use a red background color or red icon
- **AND** the status key SHALL update within 200ms of last client disconnection

#### Scenario: Status key not clickable
- **WHEN** a user attempts to click the status indicator key
- **THEN** the plugin SHALL not respond to the click
- **AND** the key SHALL remain in display-only mode

### Requirement: Dynamic Key Lifecycle Management
The plugin SHALL properly manage the lifecycle of dynamic keys to prevent memory leaks and visual artifacts.

#### Scenario: Clear dynamic keys before update
- **WHEN** the plugin needs to render new suggestions
- **AND** existing dynamic keys are present in the container
- **THEN** the plugin SHALL clear all existing dynamic keys first
- **AND** the clearing SHALL complete before creating new keys

#### Scenario: Track dynamic key references
- **WHEN** the plugin creates a dynamic key
- **THEN** the plugin SHALL store a reference to the key with its associated suggestion ID
- **AND** this reference SHALL be used for updates and cleanup

#### Scenario: Clean up on client disconnect
- **WHEN** the last WebSocket client disconnects
- **THEN** the plugin SHALL clear all dynamic suggestion keys
- **AND** the plugin SHALL release all key references
- **AND** the suggestions container SHALL be empty

### Requirement: Error Handling and Edge Cases
The plugin SHALL gracefully handle errors and edge cases during rendering without crashing.

#### Scenario: Handle missing key data during render
- **WHEN** the plugin attempts to render suggestions
- **AND** the expected container key is not found in keyData
- **THEN** the plugin SHALL log a warning message
- **AND** the plugin SHALL continue running without crashing

#### Scenario: Handle Flex SDK draw errors
- **WHEN** plugin.draw() call fails or throws an error
- **THEN** the plugin SHALL catch the error
- **AND** the plugin SHALL log the error with context (key uid, operation type)
- **AND** the plugin SHALL continue processing other keys

#### Scenario: Handle malformed suggestion data
- **WHEN** a suggestion in the update message is missing required fields (e.g., id or text)
- **THEN** the plugin SHALL skip that specific suggestion
- **AND** the plugin SHALL log a warning about the malformed data
- **AND** the plugin SHALL render other valid suggestions normally

### Requirement: Render Performance
The plugin SHALL render suggestions efficiently to avoid delays or visual lag on the Flexbar device.

#### Scenario: Complete render within time limit
- **WHEN** the plugin receives a suggestions_update message
- **THEN** the complete render operation (clear old + create new keys) SHALL complete within 500ms
- **AND** intermediate states SHALL not be visible to the user

#### Scenario: Debounce rapid suggestion updates
- **WHEN** the plugin receives multiple suggestions_update messages within 100ms
- **THEN** the plugin SHALL debounce the updates
- **AND** only the last update SHALL trigger a render operation

### Requirement: Configuration Options
The plugin SHALL support configuration options for rendering behavior.

#### Scenario: Respect maximum suggestions count config
- **WHEN** the plugin configuration specifies maxSuggestions value
- **THEN** the plugin SHALL not render more than maxSuggestions dynamic keys
- **AND** this limit SHALL apply regardless of how many suggestions are received

#### Scenario: Respect maximum text length config
- **WHEN** the plugin configuration specifies maxTextLength value
- **THEN** the plugin SHALL truncate suggestion text at maxTextLength characters
- **AND** the ellipsis SHALL be included within the maxTextLength limit

#### Scenario: Use default values when config missing
- **WHEN** configuration values are not provided
- **THEN** the plugin SHALL use default values (maxSuggestions=5, maxTextLength=50)
- **AND** the plugin SHALL log the default values being used
