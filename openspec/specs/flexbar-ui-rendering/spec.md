# flexbar-ui-rendering Specification

## Purpose
TBD - created by archiving change implement-flexbar-ui-rendering. Update Purpose after archive.
## Requirements
### Requirement: Suggestion List Rendering
The plugin SHALL render the first suggestion received from Loom extension on the Flexbar device using a default type button.

#### Scenario: Render first suggestion on default button
- **WHEN** the plugin receives a suggestions_update message with a list of suggestions
- **THEN** the plugin SHALL use `plugin.draw()` API to render the first suggestion's text on the default type button
- **AND** the plugin SHALL ignore all subsequent suggestions

#### Scenario: Render empty state when no suggestions
- **WHEN** the plugin receives an empty suggestions list
- **OR** all suggestions are cleared
- **OR** the WebSocket connection is disconnected
- **THEN** the plugin SHALL use `plugin.draw()` API to clear the suggestion button display
- **AND** the plugin SHALL clear the context key display

#### Scenario: Limit to single suggestion
- **WHEN** the plugin receives multiple suggestions
- **THEN** the plugin SHALL only render the first suggestion
- **AND** the plugin SHALL ignore all other suggestions

### Requirement: Suggestion Text Formatting
The plugin SHALL format suggestion text to fit within Flexbar key display constraints.

#### Scenario: Display full text for short suggestions
- **WHEN** a suggestion text is shorter than the maximum length (default 50 characters)
- **THEN** the plugin SHALL display the complete text without modification

#### Scenario: Truncate long suggestion text
- **WHEN** a suggestion text exceeds the maximum length
- **THEN** the plugin SHALL truncate the text to maximum length minus 3 characters
- **AND** the plugin SHALL append "..." to indicate truncation
- **AND** the plugin SHALL remove extra whitespace characters

#### Scenario: Handle special characters in text
- **WHEN** a suggestion contains special characters (newlines, tabs, emojis)
- **THEN** the plugin SHALL replace newlines and tabs with spaces
- **AND** the plugin SHALL preserve emojis if they fit within the length limit

### Requirement: Suggestion Click Interaction
The plugin SHALL provide visual feedback when a user clicks the suggestion button on the Flexbar device.

#### Scenario: Show click feedback immediately
- **WHEN** a user presses the suggestion button
- **THEN** the plugin SHALL immediately use `plugin.draw()` to display "Sending..." feedback with blue background
- **AND** the plugin SHALL send `suggestion_clicked` message to Loom extension via WebSocket
- **AND** this feedback SHALL occur before sending the message to Loom extension

#### Scenario: Restore key state after click
- **WHEN** the click feedback is shown for the suggestion button
- **THEN** after 500ms the plugin SHALL restore the button to its normal visual state showing the original suggestion
- **AND** this restoration SHALL occur regardless of Loom extension response

#### Scenario: Prevent double-click during feedback
- **WHEN** the suggestion button is in "sending" feedback state
- **AND** the user clicks the button again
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

### Requirement: Manifest Configuration
The plugin manifest.json SHALL configure the suggestion button as a default type button.

#### Scenario: Suggestion button configuration
- **WHEN** checking the suggestions button configuration in manifest.json
- **THEN** the `keyType` field SHALL be `"default"`
- **AND** the `clickable` field SHALL be `true`
- **AND** the configuration SHALL not contain `subkeyNum` or other dynamic key specific fields

### Requirement: Context Text Display
The plugin SHALL display preceding text (前文) on a dedicated context key to provide cursor context to users.

#### Scenario: Render context text on context key
- **WHEN** the plugin receives a `suggestions_update` message containing `contextText`
- **THEN** the plugin SHALL use `plugin.draw()` API to render the context text on the context key
- **AND** the plugin SHALL truncate the text to approximately 10 characters if it exceeds the limit
- **AND** the plugin SHALL append "..." prefix to indicate truncated text

#### Scenario: Display empty state when no context
- **WHEN** the plugin receives an empty or undefined `contextText`
- **OR** the WebSocket connection is disconnected
- **THEN** the plugin SHALL display a default placeholder text (e.g., "..." or blank) on the context key

#### Scenario: Update context when suggestions update
- **WHEN** the plugin receives a new `suggestions_update` message
- **THEN** the plugin SHALL update the context key display with the new `contextText`
- **AND** the update SHALL occur synchronously with the suggestion update

### Requirement: Context Key Configuration
The plugin manifest SHALL configure the context key as a display-only (non-clickable) default type button.

#### Scenario: Context key manifest configuration
- **WHEN** checking the context key configuration in manifest.json
- **THEN** the `keyType` field SHALL be `"default"`
- **AND** the `clickable` field SHALL be `false` or omitted
- **AND** the CID SHALL be `com.bbfat.loomflexbarplugin.context`

#### Scenario: Context key visual style
- **WHEN** the context key is rendered
- **THEN** the key SHALL use a distinct background color to differentiate from suggestion key
- **AND** the text SHALL be displayed in a readable font color

