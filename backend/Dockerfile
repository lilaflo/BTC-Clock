# syntax = docker/dockerfile:1

# Declare ARGs before FROM
ARG NODE_VERSION=22
ARG PNPM_VERSION=9.15.4
ARG SUPERCRONIC_VERSION=0.2.29
ARG SUPERCRONIC=supercronic-linux-amd64
ARG SUPERCRONIC_SHA1SUM=cd48d45c4b10f3f0bfdd3a57d054cd05ac96812b

FROM node:${NODE_VERSION}-alpine AS base

LABEL fly_launch_runtime="Node.js"

# Install pnpm globally
RUN npm install -g pnpm@${PNPM_VERSION}

# App lives here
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
RUN apk add --no-cache build-base python3 curl ca-certificates

# Install node modules
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod=false

# Install supercronic
RUN curl -fsSLO "https://github.com/aptible/supercronic/releases/download/v${SUPERCRONIC_VERSION}/${SUPERCRONIC}" \
    && echo "${SUPERCRONIC_SHA1SUM}  ${SUPERCRONIC}" | sha1sum -c - \
    && chmod +x "$SUPERCRONIC" \
    && mv "$SUPERCRONIC" "/usr/local/bin/${SUPERCRONIC}" \
    && ln -s "/usr/local/bin/${SUPERCRONIC}" /usr/local/bin/supercronic

# Copy application code
COPY . .

# Build TypeScript
RUN pnpm build

# Final stage for app image
FROM base

# Install required packages
RUN apk add --no-cache ca-certificates

# Copy built application
COPY --from=build /app/dist /app/dist
COPY --from=build /app/node_modules /app/node_modules
COPY --from=build /app/package.json /app/package.json
COPY --from=build /app/crontab /app/crontab
COPY --from=build /usr/local/bin/supercronic /usr/local/bin/supercronic

# Create entrypoint script
RUN echo '#!/bin/sh\nif [ "$FLY_PROCESS_GROUP" = "cron" ]; then\n  cd /app && supercronic /app/crontab\nelse\n  cd /app && node dist/index.js\nfi' > /app/entrypoint.sh && \
    chmod +x /app/entrypoint.sh

# Start the server by default, this can be overwritten at runtime
EXPOSE 3000

ENTRYPOINT ["/app/entrypoint.sh"]