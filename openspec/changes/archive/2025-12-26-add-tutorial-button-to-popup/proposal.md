# Change: Add Tutorial Button to Popup

## Why
After user login, the "欢迎页" (Welcome Page) button in the bottom-left corner of the popup can be enhanced to provide better access to tutorial documentation. Replacing it with a "如何使用？" (How to use?) button that provides access to tutorial documentation improves user onboarding and discoverability of features. The hover interaction with a popover tooltip enhances the user experience by providing visual feedback and context.

## What Changes
- **MODIFIED**: Welcome page button behavior in popup UI (bottom-left corner)
  - When user is logged in, replace "欢迎页" button with "如何使用？" button
  - Button text changes to "教程文档" on hover
  - Show popover tooltip on hover (white rounded rectangle design)
  - On click, navigate to tutorial page (URL placeholder to be configured later)
  - When user is not logged in, button remains as "欢迎页" with original behavior

## Impact
- **Affected specs**: New capability `popup-ui` (popup user interface)
- **Affected code**: 
  - `src/popup/App.tsx` - Modify welcome page button section (bottom-left fixed position) to conditionally render tutorial button when user is logged in
  - Use custom `Popover` component from `@/components` for tooltip functionality

## Design Decisions
- Use custom `Popover` component from `@/components` for consistent styling with project design system
- Button maintains existing styling and behavior patterns
- Tutorial URL will be configurable (placeholder for now)
- Hover state changes button text dynamically
- Only applies to logged-in users; non-logged-in users see original "欢迎页" button

