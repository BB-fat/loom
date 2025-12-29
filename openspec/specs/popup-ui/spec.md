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

