# Change: Add FlexBar Only Display Mode

## Why
Users with FlexBar hardware devices may prefer to have suggestions displayed only on the FlexBar screen, without the browser ghost text or bubble overlay appearing on web pages. This provides a cleaner browsing experience while still benefiting from AI suggestions through the physical device.

## What Changes
- Add a new toggle setting "仅在 FlexBar 上显示" (FlexBar Only Mode) in the popup's FlexBar integration section
- Default state is OFF (suggestions display in both browser and FlexBar as currently)
- When enabled, suggestions will only be sent to FlexBar and will not render ghost text or bubble overlays in the browser
- The setting only appears when FlexBar integration is enabled
- Clicking a suggestion on FlexBar still triggers text insertion in the browser

## Impact
- Affected specs: `flexbar-loom-integration`, `popup-ui`
- Affected code:
  - `src/lib/storage.ts` - Add new storage item for flexbar-only mode
  - `src/popup/App.tsx` - Add new toggle in FlexBar section
  - `src/background/loom-agent/index.ts` - Conditionally skip sending suggestion to content script
  - `src/content/Hint/index.tsx` - Respect flexbar-only mode setting
