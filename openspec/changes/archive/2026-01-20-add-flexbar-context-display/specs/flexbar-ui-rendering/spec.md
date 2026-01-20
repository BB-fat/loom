## ADDED Requirements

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
- **AND** the plugin SHALL clear the context key display

#### Scenario: Limit to single suggestion
- **WHEN** the plugin receives multiple suggestions
- **THEN** the plugin SHALL only render the first suggestion
- **AND** the plugin SHALL ignore all other suggestions
