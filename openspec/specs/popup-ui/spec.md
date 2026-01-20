# popup-ui Specification

## Purpose
TBD - created by archiving change add-tutorial-button-to-popup. Update Purpose after archive.
## Requirements
### Requirement: Tutorial Button in Popup
The popup SHALL display a "如何使用？" (How to use?) button in the bottom-left corner when the user is logged in, replacing the "欢迎页" (Welcome Page) button. On hover, the button text SHALL change to "教程文档" (Tutorial Documentation) and display a popover tooltip. Clicking the button SHALL navigate to the tutorial page.

#### Scenario: User views tutorial button when logged in
- **WHEN** user is logged in
- **THEN** the popup SHALL display "如何使用？" button in the bottom-left corner in place of the "欢迎页" button
- **AND** the button SHALL use the same styling as other primary buttons in the popup
- **AND** the button SHALL be positioned in the fixed bottom-left area of the popup

#### Scenario: User hovers over tutorial button
- **WHEN** user hovers over the "如何使用？" button
- **THEN** the button text SHALL change to "教程文档"
- **AND** a popover tooltip SHALL appear near the button
- **AND** the popover SHALL have a white background with rounded corners
- **AND** the popover SHALL be positioned appropriately relative to the button

#### Scenario: User clicks tutorial button
- **WHEN** user clicks the tutorial button
- **THEN** the system SHALL navigate to the tutorial page
- **AND** the tutorial page URL SHALL be configurable (placeholder for now)

#### Scenario: User is not logged in
- **WHEN** user is not logged in
- **THEN** the popup SHALL display the "欢迎页" (Welcome Page) button in the bottom-left corner as before
- **AND** clicking the button SHALL navigate to the welcome page
- **AND** the tutorial button SHALL NOT be displayed

### Requirement: Conditional FlexBar Settings Display
The popup SHALL conditionally render the FlexBar settings section based on WebSocket connection status.

#### Scenario: FlexBar connected - show settings section
- **WHEN** user opens the popup
- **AND** FlexBar WebSocket connection is established (connected = true)
- **THEN** the popup SHALL display the FlexBar settings section
- **AND** the section SHALL show the connection status indicator
- **AND** the section SHALL show the AI suggestion toggle

#### Scenario: FlexBar disconnected - hide settings section
- **WHEN** user opens the popup
- **AND** FlexBar WebSocket connection is not established (connected = false)
- **THEN** the popup SHALL NOT display the FlexBar settings section
- **AND** user SHALL not see any FlexBar-related controls

#### Scenario: FlexBar connection lost while popup open
- **WHEN** the popup is open showing FlexBar settings
- **AND** the FlexBar WebSocket connection is lost
- **THEN** the FlexBar settings section SHALL be hidden
- **AND** the UI SHALL update within 2 seconds of connection loss

### Requirement: FlexBar AI Suggestion Toggle
The popup SHALL provide a toggle control for enabling/disabling AI suggestions on the FlexBar device.

#### Scenario: Display suggestion toggle when connected
- **WHEN** FlexBar is connected
- **THEN** the popup SHALL display an "AI 建议" toggle switch
- **AND** the toggle SHALL show its current state (ON/OFF)
- **AND** the toggle SHALL have subtitle "启用后在 FlexBar 显示补全建议"

#### Scenario: Toggle default state
- **WHEN** user first connects to FlexBar
- **AND** no previous preference is stored
- **THEN** the AI suggestion toggle SHALL default to ON (enabled)

#### Scenario: User toggles AI suggestions off
- **WHEN** user toggles the AI suggestion switch to OFF
- **THEN** the toggle state SHALL be saved to storage
- **AND** the background script SHALL stop sending suggestions to FlexBar

#### Scenario: User toggles AI suggestions on
- **WHEN** user toggles the AI suggestion switch to ON
- **THEN** the toggle state SHALL be saved to storage
- **AND** the background script SHALL resume sending suggestions to FlexBar

### Requirement: FlexBar Only Mode Toggle in Popup
The popup UI SHALL display a "仅在 FlexBar 上显示" (FlexBar Only) toggle within the FlexBar integration section that allows users to enable or disable FlexBar-exclusive suggestion display.

#### Scenario: FlexBar only toggle visible when FlexBar enabled
- **WHEN** FlexBar integration is enabled
- **THEN** the popup SHALL display a "仅在 FlexBar 上显示" toggle below the FlexBar integration toggle
- **AND** the toggle SHALL use the same styling as other toggles in the popup
- **AND** the toggle SHALL have a descriptive subtitle explaining its function

#### Scenario: FlexBar only toggle hidden when FlexBar disabled
- **WHEN** FlexBar integration is disabled
- **THEN** the "仅在 FlexBar 上显示" toggle SHALL NOT be visible
- **AND** the FlexBar only mode setting SHALL be automatically set to false

#### Scenario: User enables FlexBar only mode
- **WHEN** user toggles the "仅在 FlexBar 上显示" switch to ON
- **THEN** the toggle SHALL display the enabled state with brand gradient background
- **AND** the setting SHALL be persisted immediately

#### Scenario: User disables FlexBar only mode
- **WHEN** user toggles the "仅在 FlexBar 上显示" switch to OFF
- **THEN** the toggle SHALL display the disabled state
- **AND** suggestions SHALL resume displaying in both browser and FlexBar

#### Scenario: Default state of FlexBar only mode
- **WHEN** user first enables FlexBar integration
- **THEN** the FlexBar only mode toggle SHALL default to OFF
- **AND** suggestions SHALL display in both browser and FlexBar

