/**
 * Fetch latest BTC prices from blockchain.info
 * Executed every 5 minutes via crontab
 */
import type { PriceResponse } from "../types/PriceResponse.js";
import redis from "./init.js";

console.debug("Fetching BTC prices at", new Date().toISOString());

try {
  if (!redis.isOpen) {
    await redis.connect();
  }

  const response = await fetch("https://blockchain.info/ticker");
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const prices = await response.json() as PriceResponse;
  const timestamp = new Date().toISOString();
  const score = Date.now();

  // Store all currency prices in history (keep last 100 entries per currency)
  for (const [symbol, data] of Object.entries(prices)) {
    await redis.zAdd(`history:${symbol}`, {
      score,
      value: JSON.stringify({ price: data.last, timestamp }),
    });
    await redis.zRemRangeByRank(`history:${symbol}`, 0, -101);
  }

  console.debug(`Saved ${Object.keys(prices).length} currencies`);
  await redis.quit();
  process.exit(0);
} catch (error) {
  console.error("Failed to fetch or save prices:", error);
  if (redis.isOpen) {
    await redis.quit();
  }
  process.exit(1);
}
