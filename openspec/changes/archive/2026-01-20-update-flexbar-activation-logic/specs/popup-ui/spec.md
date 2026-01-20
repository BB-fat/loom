## ADDED Requirements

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
