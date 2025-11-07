/**
 * Import latest price from blockchain.info
 * This script is executed every 5 minutes via crontab
 */
import type { PriceResponse } from "../types/PriceResponse.js";
import redis from "./init.js";

console.log("Starting price fetch at", new Date().toISOString());
console.log("Redis URL:", process.env.REDIS_URL ? "Set" : "Not set");

try {
  // Ensure Redis is connected
  if (!redis.isOpen) {
    console.log("Redis not connected, attempting to connect...");
    await redis.connect();
  }

  console.log("Redis connected, fetching prices from blockchain.info...");
  const response = await fetch("https://blockchain.info/ticker");
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const prices = await response.json() as PriceResponse;
  const timestamp = new Date().toISOString();

  console.log("Received prices:", Object.keys(prices).length, "symbols");

  // Save prices to Redis
  for (const symbol of Object.keys(prices)) {
    const price = prices[symbol].last;
    console.log(`Saving price for ${symbol}: ${price}`);

    try {
      // Store the latest price with timestamp
      await redis.hSet(`price:${symbol}`, {
        price: price.toString(),
        timestamp,
      });

      // Store historical prices (keep last 1000 entries)
      await redis.zAdd(`history:${symbol}`, {
        score: Date.now(),
        value: JSON.stringify({ price, timestamp }),
      });

      // Trim historical data to last 1000 entries
      await redis.zRemRangeByRank(`history:${symbol}`, 0, -1001);
    } catch (redisError) {
      console.error(`Failed to save price for ${symbol}:`, redisError);
      throw redisError;
    }
  }

  console.log("Successfully saved all prices");
  await redis.quit();
  process.exit(0);
} catch (error) {
  console.error("Failed to fetch or save prices:", error);
  if (redis.isOpen) {
    await redis.quit();
  }
  process.exit(1);
}
