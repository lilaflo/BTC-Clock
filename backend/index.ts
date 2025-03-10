import { serve } from "bun";
import redis from "./init";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET",
  "Access-Control-Allow-Headers": "*",
};

// Connect to Redis
await redis.connect();
console.log("Web server connected to Redis");

serve({
  fetch(req) {
    if (req.method === "OPTIONS") {
      return new Response("OK", { headers: corsHeaders });
    }

    // Return 204 if favicon.ico is requested
    if (req.url.includes("favicon.ico")) {
      return new Response("No content", { status: 204 });
    }

    const url = new URL(req.url);
    const symbol = url.searchParams.get("symbol");
    if (!symbol) {
      return new Response("No symbol provided", { status: 400 });
    }

    return handleRequest(symbol);
  },
  port: 3000,
});

async function handleRequest(symbol: string) {
  try {
    if (!redis.isOpen) {
      console.log("Redis connection lost, attempting to reconnect...");
      await redis.connect();
    }

    // Get historical prices
    const prices = await redis.zRange(`history:${symbol}`, 0, 99, {
      REV: true, // Get in reverse order (newest first)
    });

    const formattedPrices = prices.map((item) => JSON.parse(item));

    const response = new Response(JSON.stringify(formattedPrices));

    // Add CORS headers
    for (const corsHeader of Object.keys(corsHeaders)) {
      response.headers.append(
        corsHeader,
        corsHeaders[corsHeader as keyof typeof corsHeaders]
      );
    }

    return response;
  } catch (error) {
    console.error("Error fetching prices:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}
