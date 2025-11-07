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
- **State**: Pinia with automatic persistence
- **Charts**: ApexCharts for visualization

## Prerequisites

### For Local Development Only

Choose one option for backend development:

**Option 1: Docker Compose (Easier)**
- Docker & Docker Compose
- Automatically starts Redis + Backend together
- No manual Redis setup needed

**Option 2: Local Redis**
- Node.js 22+
- pnpm 9.0+
- Redis server (installed locally)
- Requires manual Redis management

**For Frontend Development:**
- Node.js 22+
- pnpm 9.0+
- Rust & Tauri CLI (for desktop app builds)

**Note**: Docker Compose is for local development only. Production deployment to Fly.io uses the standard Dockerfile.

## Quick Start

### Install Dependencies

```bash
pnpm install
```

### Start Full Development Environment

**Option 1: With Docker (Recommended)**
```bash
pnpm dev
```

This single command will:
- 🐳 Start Docker Compose (Redis + Backend with hot reload)
- 🎨 Start Frontend dev server (Vite)
- 📊 Display color-coded logs from both services

**Requirements**: Docker & Docker Compose must be running.

**Option 2: Without Docker (Local Redis)**
```bash
pnpm dev:local
```

This command starts:
- 🔧 Backend dev server (tsx with hot reload)
- 🎨 Frontend dev server (Vite)

**Requirements**: Local Redis server must be running and `REDIS_URL` environment variable set (e.g., `redis://localhost:6379`).

### Backend Development (Individual)

**With Docker Compose:**
```bash
cd backend
docker-compose up
```

**Without Docker:**
```bash
# Requires Redis running and REDIS_URL env var set
pnpm dev:backend

# Or navigate to backend directory
cd backend
pnpm dev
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
- `pnpm dev:local` - Start full dev environment (Local backend + Frontend) - **requires local Redis**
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
│   ├── docker-compose.yml   # LOCAL DEV ONLY: Redis + Backend
│   ├── Dockerfile.dev       # LOCAL DEV ONLY: Dev image with hot reload
│   ├── Dockerfile           # PRODUCTION: Fly.io deployment image
│   ├── fly.toml            # PRODUCTION: Fly.io deployment config
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.vue         # Main component
│   │   ├── components/     # Vue components
│   │   └── stores/         # Pinia stores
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
- **docker-compose.yml**: Runs Redis + Backend in containers (local dev only)
- **Dockerfile.dev**: Development image with hot reload via tsx
- **pnpm dev** or **pnpm dev:local**: Start development servers

### Production Deployment
- **Dockerfile**: Production image for Fly.io (Node.js Alpine, compiled JS)
- **fly.toml**: Fly.io deployment configuration
- **fly deploy**: Deploy to production

**Key Difference**: Docker Compose is NOT used in production. Fly.io uses the standard Dockerfile directly.

## Development Tips

- Use `pnpm` for all package management (not npm or yarn)
- Backend uses `tsx` for hot reloading during development
- Production backend runs compiled JavaScript from `dist/`
- Frontend settings persist automatically via Tauri store
- Always create feature branches (never commit to `main`)

## License

Private project

## Tech Stack

**Backend**: Node.js, Fastify, Redis, TypeScript, Vitest
**Frontend**: Vue 3, Vite, Tauri, Pinia, ApexCharts
**Tools**: pnpm workspaces, tsx, supercronic

---

Built with [Fastify](https://fastify.dev), [Vue](https://vuejs.org), and [Tauri](https://tauri.app)
