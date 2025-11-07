# BTC Clock Backend

Node.js + Fastify backend service for the BTC Clock application. Fetches and stores Bitcoin prices from blockchain.info.

> **Note**: This README covers **local development only**. For production deployment to Fly.io, see the main [project README](../README.md#deployment).

## Features

- Fastify web server with CORS support
- Redis for price data storage and history
- Cron job for fetching prices every 5 minutes
- TypeScript with hot reloading (tsx)
- Unit tests with Vitest

## Local Development Prerequisites

Choose one of the following:

### Option 1: Docker Compose (Recommended)
- Docker & Docker Compose
- Automatically starts Redis + Backend together

### Option 2: Local Redis
- Node.js 22+
- pnpm 9.0+
- Redis server (installed locally)

## Quick Start

### Using Docker Compose (Recommended)

1. **Start services**
   ```bash
   docker-compose up
   ```

   This will:
   - Start Redis on port 6379
   - Start backend on port 3000
   - Enable hot reloading for development

2. **Stop services**
   ```bash
   docker-compose down
   ```

3. **View logs**
   ```bash
   docker-compose logs -f backend
   ```

4. **Rebuild after dependency changes**
   ```bash
   docker-compose up --build
   ```

### Using Local Development

1. **Install dependencies**
   ```bash
   pnpm install
   ```

2. **Start Redis** (if not already running)
   ```bash
   # macOS with Homebrew
   brew services start redis

   # Linux
   sudo systemctl start redis

   # Or use Docker for Redis only
   docker run -d -p 6379:6379 redis:7-alpine
   ```

3. **Set environment variables**
   ```bash
   cp .env.example .env
   # Edit .env and set REDIS_URL=redis://localhost:6379
   ```

4. **Start development server**
   ```bash
   pnpm dev
   ```

## Available Commands

```bash
# Development
pnpm dev              # Start with hot reload (tsx)
pnpm start            # Start compiled server

# Build
pnpm build            # Compile TypeScript to dist/

# Testing
pnpm test             # Run tests with Vitest
pnpm test run         # Run tests once (no watch)

# Manual price fetch
pnpm cron             # Fetch prices manually
```

## API Endpoints

### GET `/`

Fetch historical BTC prices for a currency.

**Query Parameters:**
- `symbol` (required): Currency code (USD, EUR, GBP, etc.)

**Response:**
```json
[
  {
    "price": 45000.50,
    "timestamp": "2025-01-07T12:00:00.000Z"
  },
  {
    "price": 44500.25,
    "timestamp": "2025-01-07T11:55:00.000Z"
  }
]
```

Returns up to 100 most recent prices in descending order.

**Example:**
```bash
curl "http://localhost:3000/?symbol=USD"
```

### GET `/favicon.ico`

Returns 204 No Content (prevents favicon requests from logging).

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `NODE_ENV` | Node environment | `development` |
| `FLY_PROCESS_GROUP` | Fly.io process group (web/cron) | - |

## Project Structure

```
backend/
├── src/
│   ├── index.ts         # Fastify web server
│   ├── crontab.ts       # Price fetcher script
│   ├── init.ts          # Redis client initialization
│   ├── index.test.ts    # API endpoint tests
│   └── utils.test.ts    # Utility function tests
├── types/
│   ├── PriceResponse.d.ts
│   ├── PriceRecord.d.ts
│   └── Symbol.d.ts
├── dist/                # Compiled JavaScript (gitignored)
├── docker-compose.yml   # Docker Compose for development
├── Dockerfile           # Production Docker image
├── Dockerfile.dev       # Development Docker image
├── fly.toml            # Fly.io deployment config
├── crontab             # Supercronic schedule
└── package.json
```

## Redis Data Structure

### Keys

- `price:{SYMBOL}` (hash): Latest price and timestamp
  - Fields: `price`, `timestamp`

- `history:{SYMBOL}` (sorted set): Historical prices
  - Score: Unix timestamp (milliseconds)
  - Value: JSON string `{"price": number, "timestamp": string}`
  - Automatically trimmed to last 1000 entries

### Example

```bash
# Get latest USD price
redis-cli HGETALL price:USD

# Get 5 most recent USD prices
redis-cli ZREVRANGE history:USD 0 4
```

## Development Tips

### Hot Reloading

Both local development and Docker Compose use `tsx` for automatic TypeScript reloading. Save any `.ts` file to restart the server.

### Docker Compose Tips

```bash
# Run commands in backend container
docker-compose exec backend pnpm test
docker-compose exec backend pnpm cron

# Access Redis CLI
docker-compose exec redis redis-cli

# Remove volumes (fresh start)
docker-compose down -v
```

### Debugging

```bash
# View Redis data
docker-compose exec redis redis-cli KEYS "*"

# Monitor Redis commands
docker-compose exec redis redis-cli MONITOR

# Check backend logs
docker-compose logs -f backend
```

## Testing

```bash
# Run all tests
pnpm test

# Run tests once (CI mode)
pnpm test run

# Run specific test file
pnpm test src/index.test.ts
```

Tests use Vitest and mock Redis to avoid requiring a real connection.

## Production Build

```bash
# Build TypeScript
pnpm build

# The dist/ folder contains compiled JavaScript
ls dist/

# Run production server
NODE_ENV=production pnpm start
```

## Deployment (Production)

The backend deploys to Fly.io using the **production `Dockerfile`** (not docker-compose).

**Important**:
- ✅ Production uses `Dockerfile` (Node.js Alpine, compiled JS from `dist/`)
- ❌ Does NOT use `docker-compose.yml` (local development only)
- ❌ Does NOT use `Dockerfile.dev` (local development only)

**Deploy to Fly.io:**
```bash
# Build TypeScript first
pnpm build

# Deploy to production
fly deploy

# Monitor deployment
fly logs
fly status

# SSH into production instance
fly ssh console
```

**Architecture on Fly.io:**
- Two process groups: `web` (Fastify) and `cron` (supercronic)
- Auto-scaling: Scales to zero when idle
- Uses Upstash Redis (via `REDIS_URL` environment variable)

See main [project README](../README.md#deployment) for full deployment instructions.

## Troubleshooting

### Redis Connection Error

```
Error: Redis Client Error
```

**Solution:** Ensure Redis is running and `REDIS_URL` is correct.

```bash
# Test Redis connection
redis-cli ping
# Should return: PONG

# Check Docker Compose
docker-compose ps
```

### Port Already in Use

```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solution:** Stop the process using port 3000 or change the port mapping in docker-compose.yml.

```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>
```

### TypeScript Compilation Errors

```bash
# Clean build artifacts
rm -rf dist/

# Rebuild
pnpm build
```

## License

Private project
