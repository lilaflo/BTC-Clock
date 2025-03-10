# syntax = docker/dockerfile:1

# Declare ARGs before FROM
ARG BUN_VERSION=1.2.4
ARG SUPERCRONIC_VERSION=0.2.29
ARG SUPERCRONIC=supercronic-linux-amd64
ARG SUPERCRONIC_SHA1SUM=cd48d45c4b10f3f0bfdd3a57d054cd05ac96812b

FROM oven/bun:${BUN_VERSION}-slim AS base

LABEL fly_launch_runtime="Bun"

# Bun app lives here
WORKDIR /app

# Set production environment
ENV NODE_ENV="production"

# Throw-away build stage to reduce size of final image
FROM base AS build

# Make ARGs available in this stage
ARG SUPERCRONIC_VERSION
ARG SUPERCRONIC
ARG SUPERCRONIC_SHA1SUM

# Install packages needed to build node modules
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y build-essential pkg-config python-is-python3 curl ca-certificates

# Install node modules
COPY bun.lock package-lock.json package.json ./
RUN bun install --ci

# Install supercronic
RUN curl -fsSLO "https://github.com/aptible/supercronic/releases/download/v${SUPERCRONIC_VERSION}/${SUPERCRONIC}" \
    && echo "${SUPERCRONIC_SHA1SUM}  ${SUPERCRONIC}" | sha1sum -c - \
    && chmod +x "$SUPERCRONIC" \
    && mv "$SUPERCRONIC" "/usr/local/bin/${SUPERCRONIC}" \
    && ln -s "/usr/local/bin/${SUPERCRONIC}" /usr/local/bin/supercronic

# Copy application code
COPY . .

# Final stage for app image
FROM base

# Install required packages
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y ca-certificates && \
    rm -rf /var/lib/apt/lists/*

# Copy built application
COPY --from=build /app /app
COPY --from=build /usr/local/bin/supercronic /usr/local/bin/supercronic

# Create entrypoint script
RUN echo '#!/bin/sh\nif [ "$FLY_PROCESS_GROUP" = "cron" ]; then\n  cd /app && supercronic /app/crontab\nelse\n  cd /app && bun index.ts\nfi' > /app/entrypoint.sh && \
    chmod +x /app/entrypoint.sh

# Start the server by default, this can be overwritten at runtime
EXPOSE 3000

ENTRYPOINT ["/app/entrypoint.sh"]