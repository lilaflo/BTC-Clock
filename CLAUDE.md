# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

BTC Clock is a desktop application for tracking Bitcoin prices across multiple currencies. It consists of:

- **Frontend**: Tauri-based desktop app (Vue 3 + TypeScript)
- **Backend**: Node.js/Fastify web server with Redis storage

The backend fetches BTC prices from blockchain.info every 5 minutes and stores the last 100 entries per currency in Redis. The HTTP API serves price history for requested currencies. The frontend displays real-time prices with charts and configurable alarms.

**Monorepo Structure**: This is a pnpm workspace monorepo with two scoped packages:
- `@btcclock/backend` - Node.js/Fastify backend
- `@btcclock/frontend` - Vue 3/Tauri frontend

## Development Commands

### Root (Monorepo)
```bash
pnpm install             # Install all workspace dependencies
pnpm dev                # Start full dev environment (Docker Compose + Frontend)
pnpm dev:backend        # Start backend dev server only (requires Redis)
pnpm dev:frontend       # Start frontend dev server only
pnpm build:backend      # Build backend
pnpm build:frontend     # Build frontend
pnpm test               # Run tests in all packages
```

### Backend (Node.js + Fastify + pnpm)
```bash
cd backend
pnpm install            # Install dependencies
pnpm dev                # Start web server with watch mode (port 3000)
pnpm build              # Compile TypeScript to dist/
pnpm start              # Start compiled server
pnpm cron               # Run price fetch manually
pnpm test               # Run tests with vitest
```

**Environment**: Requires `REDIS_URL` environment variable for Redis connection.

### Frontend (Tauri + Vue + pnpm)
```bash
cd frontend
pnpm install            # Install dependencies
pnpm run dev            # Start Vite dev server (port 1420) - uses .env.development
pnpm run build          # Build production bundle - uses .env.production
pnpm tauri dev          # Run Tauri app in development
pnpm tauri build        # Build production Tauri app
vue-tsc --noEmit        # Type check without emitting
```

**Environment Variables**: Frontend uses Vite's built-in `.env` file support:
- `.env.development`: Development settings (connects to `http://localhost:3000`)
- `.env.production`: Production settings (connects to `https://btcapi.code-nexus.co`)
- `.env.example`: Template for developers

### Git Workflow
- Never commit directly to `main` branch
- Always create feature branches for changes
- Clean staging area after commits

## Architecture

### Backend Architecture

**Redis Data Structure:**
- `history:{SYMBOL}` (sorted set): Last 100 prices per currency, scored by timestamp

**Processes:**
- Fastify HTTP server (`src/index.ts`) serving price history via `GET /?symbol={SYMBOL}`
- Price fetcher cron job (`src/crontab.ts`) runs every 5 minutes via supercronic

**API Endpoint:**
- `GET /?symbol=USD` - Returns last 100 prices for specified currency in reverse chronological order

**API Response Format:**
```typescript
[{ price: number, timestamp: string }, ...]
```

**Simplifications from previous version:**
- Removed separate `price:{SYMBOL}` hash (history sorted set is sufficient)
- Reduced history from 1000 to 100 entries per currency
- Simplified error handling and logging

### Frontend Architecture

**Tech Stack:**
- Vue 3 Composition API with `<script setup>`
- Pinia for state management (with custom persistence plugin)
- ApexCharts for price visualization
- Tauri 2 for native capabilities

**Key Components:**
- `App.vue`: Main component managing price updates, alarms, and charts
- `Settings.vue`: Settings panel for currency, colors, alarms, update intervals
- `AlarmSettings.vue`: Dedicated alarm configuration component

**State Management:**
- `stores/settings.ts`: Centralized settings (currency, locale, colors, alarms, chart options)
  - Persisted automatically via custom persistence plugin
  - Color constants defined outside store to prevent reactivity issues

**Persistence System:**
- `stores/persistence/`: Custom Pinia persistence plugin with environment auto-detection
  - `index.ts`: Plugin factory with auto-detection logic
  - `tauri.ts`: TauriStorageAdapter for desktop app (uses @tauri-apps/plugin-store)
  - `session.ts`: SessionStorageAdapter for browser fallback
  - `types.ts`: TypeScript interfaces for storage adapters
  - Auto-selects appropriate storage backend based on environment (__TAURI__ detection)
  - Stores use declarative `persist: { key: 'store-key' }` option to enable persistence

**Rust Backend (Tauri):**
- `main.rs`: Timer management system with `schedule_timer` and `cancel_timer` commands
  - Uses Tokio async runtime for scheduling
  - Maintains timer state with unique IDs
  - Enables precise alarm scheduling without setInterval drift

**Price Fetching:**
- Backend URL configured via `VITE_BACKEND_URL` environment variable
  - Development (`.env.development`): `http://localhost:3000`
  - Production (`.env.production`): `https://btcapi.code-nexus.co`
- Vite automatically loads the appropriate `.env` file based on mode
- Updates synchronized to minute boundaries based on `updateInterval` setting
- Re-fetches on window focus regain

### Type Definitions

Located in `backend/types/` and `frontend/types/`:
- `CurrencyData.ts`: Price data structure from API
- `PriceResponse.ts`: blockchain.info API response format

### Source Structure

Backend uses `src/` for TypeScript source files, compiled to `dist/` for production:
- `src/index.ts`: Fastify web server
- `src/crontab.ts`: Price fetcher cron job
- `src/init.ts`: Redis client initialization (auto-connects on import)

**Important**: Redis client connects automatically when `init.ts` is imported. Do NOT call `redis.connect()` again in consuming files to avoid "Socket already opened" errors.

## Important Patterns

### Persistence Plugin
The custom persistence plugin (`stores/persistence/`) automatically detects the runtime environment:
1. Tries Tauri first (checks for `__TAURI__` global) - uses @tauri-apps/plugin-store
2. Falls back to sessionStorage for browser environment
3. Falls back to no-op adapter if no storage available

To enable persistence for a Pinia store:
```typescript
export const useMyStore = defineStore('myStore', {
  state: () => ({ ... }),
  persist: {
    key: 'my-store-key'  // Optional, defaults to pinia-{storeId}
  }
});
```

### Color Management
Colors are defined as constants (`DEFAULT_COLORS`) outside the Pinia store to avoid Vue reactivity issues. Use `setColor()` action to update colors.

### Timer Scheduling
The frontend uses Tauri's Rust-based timer system instead of JavaScript `setInterval` for precise scheduling. Always cancel timers on component unmount.

### Alarm Logic
Alarms trigger only on threshold crossings (price moving from below to above, or above to below). Prevents repeated alarm firing.

### Price History
Backend maintains sorted sets `history:{SYMBOL}` with timestamp-based scores, automatically trimming to last 100 entries per currency.

## Deployment

### Local Development
- **docker-compose.yml**: Local dev environment (Redis + Backend + Cron) - LOCAL ONLY
- **Dockerfile.dev**: Development image with hot reload via tsx and supercronic - LOCAL ONLY
- **crontab.dev**: Development cron schedule (runs every 5 minutes)
- Run with `pnpm dev` from root directory
- Cron job runs immediately on startup, then every 5 minutes

### Production
- **Dockerfile**: Production image (Node.js Alpine, compiled JS) - PRODUCTION ONLY
- **entrypoint.sh**: Starts both web server and cron job in single container
- Redis connection via `REDIS_URL` environment variable
- Deploy to your container platform of choice

**Important**: Docker Compose is NOT used in production. Use the standard Dockerfile for deployment. The production container runs both the web server and cron job together.

## Testing

Write unit tests for:
- New utility functions (use Vitest for backend tests)
- Price calculation and formatting logic
- Alarm threshold detection
- State management actions

For Tauri commands, test via integration tests or manual testing in the app.

## Technology Stack

**Backend:**
- Runtime: Node.js 22+
- Web Framework: Fastify 5
- Database: Redis 4
- TypeScript compilation via tsc
- Development: tsx for hot reloading
- Testing: Vitest

**Frontend:**
- Framework: Vue 3 (Composition API)
- Build: Vite
- Desktop: Tauri 2
- State: Pinia with persistence
- Charts: ApexCharts

**Package Management:**
- pnpm workspace monorepo
- Requires pnpm 9.0+
