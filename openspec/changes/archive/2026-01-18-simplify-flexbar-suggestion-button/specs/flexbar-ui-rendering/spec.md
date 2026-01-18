## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Manifest Configuration
The plugin manifest.json SHALL configure the suggestion button as a default type button.

#### Scenario: Suggestion button configuration
- **WHEN** checking the suggestions button configuration in manifest.json
- **THEN** the `keyType` field SHALL be `"default"`
- **AND** the `clickable` field SHALL be `true`
- **AND** the configuration SHALL not contain `subkeyNum` or other dynamic key specific fields

## REMOVED Requirements

### Requirement: Dynamic Key Lifecycle Management
**Reason**: No longer needed after switching to default type button
**Migration**: Remove `dynamicKeysState` Map and related state tracking code
