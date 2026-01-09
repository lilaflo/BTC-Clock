#!/bin/sh
set -e

# Start supercronic in the background to run the cron job
echo "Starting cron job scheduler..."
supercronic /app/crontab &

# Start the web server in the foreground
echo "Starting web server..."
exec node dist/index.js
