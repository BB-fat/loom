# Project Context

## Purpose
Loom is an AI-powered browser extension that provides intelligent text completion and suggestion assistance while users browse and interact with web content. It enhances productivity by offering contextual suggestions as users type in text fields across any website.

## Tech Stack
- **Framework**: React 19 with TypeScript 5.8
- **Extension Framework**: WXT (Web eXtension Toolkit) 0.20
- **Styling**: Tailwind CSS 4 (See [DESIGN_SPEC.md](../DESIGN_SPEC.md) for UI guidelines)
- **State Management**: RxJS 7.8 (reactive Observable streams)
- **Backend**: Supabase (PostgreSQL, Auth, Edge Functions)
- **Build Tools**: Vite (via WXT), pnpm (monorepo)
- **Linting**: ESLint 9 (flat config) + Prettier + TypeScript ESLint
- **Git Hooks**: Husky + lint-staged

## Project Conventions

### Code Style
- **Components**: PascalCase (`GhostText`, `TextBubble`, `Hint`)
- **Functions/Variables**: camelCase (`useWXTStorage`, `limitBrowserContext`)
- **Files**: lowercase with dashes for utilities, PascalCase for React components
- **Styling**: Pure Tailwind CSS 4, following [DESIGN_SPEC.md](../DESIGN_SPEC.md)
- **Formatting**: Prettier enforced via ESLint integration
- **Unused variables**: Prefix with `_` to suppress warnings
- **TypeScript**: Strict mode, no implicit `any`

### Architecture Patterns
- **Multi-script Extension Model**:
  - `background.ts` - Long-running service worker, hosts `LoomAgent` singleton
  - `content.ts` - Injected into pages, tracks input events, renders suggestions
  - `popup/` - Extension popup for settings and login status
  - `welcome/` - Onboarding/authentication flow

- **Reactive Data Flow**:
  1. Content script monitors text input events
  2. Sends behavior to background via `dispatchBehavior` message
  3. `LoomAgent` Observable debounces and filters events
  4. Calls Supabase Edge Function for AI suggestions
  5. Returns suggestions to content script via `dispatchSuggestion`
  6. Content script renders ghost text or bubble UI

- **Key Patterns**:
  - Observable-first architecture (RxJS for event streams)
  - Singleton pattern for `LoomAgent` and `TabBehaviorTracker`
  - Custom hooks bridging RxJS/WXT to React (`useObservable`, `useWXTStorage`)
  - Type-safe messaging between scripts (`@webext-core/messaging`)

### Testing Strategy
- Currently no test framework configured
- Future: Consider Vitest for unit/integration tests

### Git Workflow
- Pre-commit hooks run `prettier --write` and `eslint --fix` on staged files
- Commit messages should be concise and descriptive
- Feature branches preferred for new work

## Domain Context
- **Suggestions**: AI-generated text completions shown as ghost text or floating bubbles
- **Behaviors**: User actions tracked (text input, tab switches, clipboard) to provide context
- **Browser Context**: Aggregated state (cursor position, active tabs, clipboard, history) sent to AI model
- **Acceptance**: User presses Tab to accept suggestion, Escape to reject

## Important Constraints
- Extension must work across all websites (`<all_urls>` match pattern)
- Suggestions should be non-intrusive and easily dismissable
- Context sent to AI must be truncated to prevent token bloat (`limitBrowserContext`)
- Auth tokens stored in browser extension storage

## External Dependencies
- **Supabase**: Authentication, database, Edge Functions for AI generation
- **Edge Function**: `generate-suggestion` - accepts browser context, returns suggestions
- **Browser APIs**: storage, tabs, clipboardRead permissions required

## Directory Structure Reference
```
src/
├── entrypoints/         # WXT entry points (background, content, popup, welcome)
├── background/          # Background service logic and LoomAgent
├── content/             # Content script UI (Hint, GhostText, TextBubble)
├── popup/               # Extension popup UI
├── welcome/             # Onboarding/login pages
├── hooks/               # React hooks (useWXTStorage, useObservable, etc.)
├── lib/                 # Utilities (storage, supabase, message, caret)
└── assets/              # Static assets (CSS, images)

packages/
├── shared/              # Shared TypeScript types (Suggestion, Behavior, BrowserContext)
├── login-email/         # Email template generator
└── LoomFlexbarPlugin/   # Flexbar hardware device plugin for displaying suggestions

supabase/                # Edge Functions and migrations
```

## LoomFlexbarPlugin

A companion plugin for [Flexbar](https://flexdocumentation.readthedocs.io/) hardware devices that displays Loom AI suggestions on the physical device's display.

### Tech Stack
- **Runtime**: Node.js (CommonJS)
- **SDK**: @eniac/flexdesigner ^1.0.7
- **Communication**: WebSocket (ws ^8.19.0)
- **Build**: Rollup 4 with plugins (commonjs, node-resolve, json, terser)

### Architecture
The plugin acts as a WebSocket server (`ws://localhost:7788`) that the Loom browser extension connects to as a client.

**Communication Flow**:
1. Flexbar plugin starts WebSocket server on port 7788
2. Loom browser extension (background script) connects as client
3. Loom sends `suggestions_update` messages when AI generates suggestions
4. Flexbar displays suggestions on device screen
5. User clicks suggestion on Flexbar device
6. Plugin sends `suggestion_clicked` event back to Loom
7. Loom extension executes the actual text input in the browser

**Core Modules** (`src/modules/`):
- `websocket-server.js` - WebSocket server managing client connections
- `suggestion-manager.js` - Tracks current suggestions state
- `connection-status.js` - Monitors Loom extension connection state
- `flexbar-renderer.js` - Renders UI to Flexbar device using Flex SDK

**Key Types (CIDs)**:
- `com.bbfat.loomflexbarplugin.status` - Connection status indicator
- `com.bbfat.loomflexbarplugin.suggestions` - Suggestion display key

### WebSocket Protocol
```json
// Loom → Flexbar: Update suggestions
{ "type": "suggestions_update", "data": { "suggestions": [...] } }

// Loom → Flexbar: Status update
{ "type": "status_update", "data": { "connected": true } }

// Flexbar → Loom: User clicked suggestion
{ "type": "suggestion_clicked", "data": { "suggestionId": "uuid" } }
```

### Development
```bash
cd packages/LoomFlexbarPlugin
npm run dev      # Watch mode with auto-reload
npm run build    # Production build
```

### System Requirements
- macOS 10.15+ or Windows 10+
- FlexDesigner software 1.3.0+
- Flexbar device with firmware 1.0.0+
