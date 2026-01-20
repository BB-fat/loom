## ADDED Requirements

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
