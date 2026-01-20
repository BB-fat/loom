## ADDED Requirements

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
