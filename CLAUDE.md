# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**React Component Generator** is an AI-powered tool that generates React components from natural language descriptions. It features real-time preview using react-live and supports multiple AI providers (Anthropic Claude, Google Gemini).

## Development Commands

```bash
# Install dependencies
bun install

# Run dev server (frontend + API server)
bun run dev

# Build for production
bun run build

# Run TypeScript type checking
bun run build  # Also includes tsc -b

# Lint code
bun run lint

# Preview production build
bun run preview

# API server only (watches for changes)
bun run server
```

## Architecture

### Client-Server Split

**Frontend (Vite/React)**
- Runs on `http://localhost:5173`
- Vite proxy forwards `/api/*` requests to the Bun server
- SPA architecture with React hooks for state management

**Backend (Bun Server)**
- Runs on `http://localhost:3002`
- Acts as an API proxy for Anthropic and Google Gemini APIs
- Handles component generation, error handling, rate limiting responses
- CORS-enabled for localhost development

### Key Files

**Frontend Structure**
- `src/App.tsx` — Main app component with theme toggle, provider selection, API key management
- `src/hooks/useComponentGenerator.ts` — Core hook managing component generation state and API calls
- `src/components/` — UI components (PromptInput, ComponentCard, LivePreview, CodeView)
- `src/types/index.ts` — TypeScript type definitions (Provider, GeneratedComponent)

**Backend**
- `server/index.ts` — Single Bun server file handling all API routes
  - `GET /api/config` — Returns which providers have env keys configured
  - `POST /api/generate` — Generates component code via selected AI provider
  - Normalizes responses from different AI providers into consistent format
  - Strips code fences and ensures render() call is present

**Styling**
- `src/index.css` — Global CSS variables and theme definitions (retro/modern)
- `src/App.css` — Application layout and component-specific styles
- Uses CSS custom properties for theming; theme controlled via `data-theme` attribute on root element

## Data Flow

1. User enters prompt and selects provider in `App.tsx`
2. `useComponentGenerator` hook calls `/api/generate` with prompt and optional API key
3. Bun server:
   - Validates API key (from env or request body)
   - Calls selected provider's API with system prompt that enforces JavaScript-only inline-styled components
   - Cleans response (strips code fences, ensures `render()` call)
4. Frontend receives code, creates GeneratedComponent object with unique ID
5. `ComponentCard` displays component with:
   - `LivePreview` — Real-time rendering via react-live
   - `CodeView` — Syntax-highlighted code display
   - Action buttons (refresh, regenerate, delete)

## Configuration

**Environment Variables** (`.env`)
- `ANTHROPIC_API_KEY` — Optional; if set, users don't need to input key in UI
- `GOOGLE_API_KEY` — Optional; if set, users don't need to input key in UI

**Theme Persistence**
- Current theme stored in localStorage as `componentGeneratorTheme`
- Applied to `document.documentElement` via `data-theme` attribute
- Values: `'retro'` or `'modern'`

## Important Details

**Component Generation Constraints**
- System prompt (in `server/index.ts`) enforces plain JavaScript (no TypeScript syntax)
- All styling must be inline (no CSS imports or modules)
- React must not be imported (available as global in react-live context)
- Component must call `render(<ComponentName />)` at the end
- Components are time-stamped with microsecond precision for uniqueness

**API Provider Normalization**
- Anthropic API: extracts text from `content[].text` array
- Google Gemini: extracts text from `candidates[0].content.parts[].text`
- Both return status 503/429 for service/rate-limit errors with Korean error messages

**Build Configuration**
- `tsconfig.json` references both `tsconfig.app.json` and `tsconfig.node.json` for unified type checking
- Vite plugin for React auto JSX transform
- ESLint config in `eslint.config.js` with React Hooks rules

## Development Tips

- Frontend and backend run concurrently; if port 3002 is in use, `bun run server` will fail with Bun error
- Changes to `server/index.ts` are watched and auto-reloaded by `bun --watch`
- React-live safely sandboxes generated component code; avoid modifying LivePreview render logic lightly
- Theme toggle persists across sessions; test both retro and modern when styling changes
