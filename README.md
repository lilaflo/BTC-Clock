# BTC Clock

A desktop application for tracking Bitcoin prices across multiple currencies with real-time updates, historical charts, and configurable price alarms.

## Features

- 📊 **Real-time Price Tracking**: Monitor BTC prices in multiple fiat currencies
- 📈 **Historical Charts**: Visualize price trends with interactive ApexCharts
- ⏰ **Price Alarms**: Set threshold-based alerts for price movements
- 💾 **Persistent Settings**: Your preferences are saved locally
- 🎨 **Customizable Colors**: Personalize the interface appearance
- 🖥️ **Desktop Native**: Built with Tauri for optimal performance

## Architecture

This is a **pnpm workspace monorepo** with two scoped packages:

### Backend (`@btcclock/backend`)
- **Runtime**: Node.js 22+ with Fastify 5
- **Database**: Redis for price storage and history
- **Deployment**: Fly.io with auto-scaling
- **Cron**: Fetches prices from blockchain.info every 5 minutes

### Frontend (`@btcclock/frontend`)
- **Framework**: Vue 3 (Composition API) + TypeScript
- **Desktop**: Tauri 2 for native capabilities
- **State**: Pinia with custom persistence plugin (auto-detects environment)
- **Charts**: ApexCharts for visualization

## Prerequisites

- **Docker & Docker Compose** - For local backend development
- **Node.js 22+** - For frontend development
- **pnpm 9.0+** - Package manager
- **Rust & Tauri CLI** - For desktop app builds (optional)

**Note**: Docker Compose is for local development only. Production deployment to Fly.io uses the standard Dockerfile.

## Quick Start

### Install Dependencies

```bash
pnpm install
```

### Start Full Development Environment

```bash
pnpm dev
```

This single command will:
- 🐳 Start Docker Compose (Redis + Backend + Cron with hot reload)
- 🎨 Start Frontend dev server (Vite)
- 📊 Display color-coded logs from both services
- ⏰ Fetch BTC prices immediately on startup, then every 5 minutes

**Requirements**: Docker & Docker Compose must be running.

### Backend Development (Individual)

```bash
cd backend
docker-compose up
```

The backend server runs on `http://localhost:3000`

### Frontend Development (Individual)

```bash
# Start frontend dev server
pnpm dev:frontend

# Or navigate to frontend directory
cd frontend
pnpm run dev        # Web dev server
pnpm tauri dev      # Desktop app
```

### Build for Production

```bash
# Build backend
pnpm build:backend

# Build frontend
pnpm build:frontend

# Or build desktop app
cd frontend && pnpm tauri build
```

## Available Scripts

From the root directory:

- `pnpm dev` - Start full dev environment (Docker Compose + Frontend) - **requires Docker**
- `pnpm dev:backend` - Start backend only (requires Redis)
- `pnpm dev:frontend` - Start frontend only
- `pnpm build:backend` - Build backend for production
- `pnpm build:frontend` - Build frontend for production
- `pnpm test` - Run tests in all packages

## Environment Variables

### Backend

- `REDIS_URL`: Redis connection string (required)
  - With Docker Compose: `redis://redis:6379` (default)
  - Without Docker: `redis://localhost:6379`
- `FLY_PROCESS_GROUP`: Process group identifier for Fly.io (`web` or `cron`)

See `backend/.env.example` for a complete template.

### Frontend

The frontend uses Vite's built-in `.env` file support to configure the backend URL:

- **Development** (`.env.development`):
  - `VITE_BACKEND_URL=http://localhost:3000` - Connects to local backend
  - Used automatically when running `pnpm dev` or `pnpm run dev`

- **Production** (`.env.production`):
  - `VITE_BACKEND_URL=https://btc-clock.fly.dev` - Connects to Fly.io backend
  - Used automatically when running `pnpm build` or `pnpm tauri build`

- **Template** (`.env.example`):
  - Copy to `.env.local` for custom local configuration

**Note**: Vite only exposes environment variables prefixed with `VITE_` to the client-side code.

## API Endpoints

### GET `/`

Fetch historical BTC prices for a currency symbol.

**Query Parameters:**
- `symbol` (required): Currency code (e.g., `USD`, `EUR`, `GBP`)

**Response:**
```json
[
  {
    "price": 45000.50,
    "timestamp": "2025-01-07T12:00:00.000Z"
  }
]
```

Returns the last 100 price entries in reverse chronological order.

## Testing

```bash
# Run all tests
pnpm test

# Backend tests only
cd backend && pnpm test
```

## Project Structure

```
btcclock/
├── backend/
│   ├── src/
│   │   ├── index.ts         # Fastify web server
│   │   ├── crontab.ts       # Price fetcher
│   │   └── init.ts          # Redis client
│   ├── types/               # TypeScript definitions
│   ├── docker-compose.yml   # LOCAL DEV ONLY: Redis + Backend + Cron
│   ├── Dockerfile.dev       # LOCAL DEV ONLY: Dev image with hot reload
│   ├── crontab.dev          # LOCAL DEV ONLY: Development cron schedule
│   ├── crontab              # PRODUCTION: Production cron schedule
│   ├── Dockerfile           # PRODUCTION: Fly.io deployment image
│   ├── fly.toml            # PRODUCTION: Fly.io deployment config
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.vue         # Main component
│   │   ├── components/     # Vue components
│   │   └── stores/
│   │       ├── settings.ts        # Settings store with persistence
│   │       └── persistence/       # Custom persistence plugin
│   │           ├── index.ts       # Plugin factory with auto-detection
│   │           ├── tauri.ts       # Tauri storage adapter
│   │           ├── session.ts     # Session storage adapter
│   │           └── types.ts       # TypeScript interfaces
│   ├── src-tauri/          # Tauri Rust backend
│   └── package.json
├── pnpm-workspace.yaml     # Workspace configuration
└── package.json            # Root package with workspace scripts
```

## Deployment

### Backend Deployment (Fly.io)

The backend deploys to Fly.io using the **production `Dockerfile`** (not docker-compose):

**Architecture:**
- **Auto-scaling**: Scales to zero when idle, auto-start on requests
- **Two process groups**:
  - `web`: Fastify HTTP server (Node.js + compiled TypeScript)
  - `cron`: Supercronic for scheduled price fetches every 5 minutes
- **Database**: Upstash Redis for price data and history
- **Region**: Configurable via fly.toml (default: Singapore)

**Deployment Process:**
```bash
cd backend
pnpm build          # Compile TypeScript to dist/
fly deploy          # Deploy to Fly.io
```

**Important**:
- ✅ Uses production `Dockerfile` (Node.js Alpine, compiled JS)
- ❌ Does NOT use `docker-compose.yml` (local dev only)
- ❌ Does NOT use `Dockerfile.dev` (local dev only)

**Monitoring:**
```bash
fly logs            # View live logs
fly status          # Check deployment status
fly ssh console     # SSH into running instance
```

### Frontend Deployment

The frontend is a desktop application built with Tauri:

```bash
cd frontend
pnpm tauri build    # Build native desktop app
```

Distributable apps are created in `frontend/src-tauri/target/release/`

## Development vs Production

### Local Development
- **docker-compose.yml**: Runs Redis + Backend + Cron in containers (local dev only)
- **Dockerfile.dev**: Development image with hot reload via tsx and supercronic
- **crontab.dev**: Development cron schedule (runs every 5 minutes)
- **pnpm dev**: Start development servers (Docker Compose + Frontend)
- Cron fetches prices immediately on startup, then every 5 minutes

### Production Deployment
- **Dockerfile**: Production image for Fly.io (Node.js Alpine, compiled JS)
- **fly.toml**: Fly.io deployment configuration
- **fly deploy**: Deploy to production

**Key Difference**: Docker Compose is NOT used in production. Fly.io uses the standard Dockerfile directly.

## Development Tips

- Use `pnpm` for all package management (not npm or yarn)
- Backend uses `tsx` for hot reloading during development
- Production backend runs compiled JavaScript from `dist/`
- Frontend settings persist automatically via custom plugin (Tauri Store in desktop, sessionStorage in browser)
- The persistence plugin auto-detects the environment - no manual configuration needed
- Always create feature branches (never commit to `main`)

## License

Private project

## Tech Stack

**Backend**: Node.js, Fastify, Redis, TypeScript, Vitest
**Frontend**: Vue 3, Vite, Tauri, Pinia, ApexCharts
**Tools**: pnpm workspaces, tsx, supercronic

---

Built with [Fastify](https://fastify.dev), [Vue](https://vuejs.org), and [Tauri](https://tauri.app)
