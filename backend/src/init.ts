// REDIS_URL contains Redis URL, which is not used in this project
import { createClient, type RedisClientType } from "redis";

if (!process.env.REDIS_URL) {
  console.error("REDIS_URL environment variable is not set");
  process.exit(1);
}

const client: RedisClientType = createClient({
  url: process.env.REDIS_URL,
});

client.on("error", (err: Error) => {
  console.error("Redis Client Error", err);
  process.exit(1);
});

client.on("connect", () => {
  console.log("Redis Client Connected");
});

client.on("ready", () => {
  console.log("Redis Client Ready");
});

client.on("end", () => {
  console.log("Redis Client Connection Ended");
});

// Don't connect here for the web process, let the process handle it
if (process.env.FLY_PROCESS_GROUP === "cron") {
  await client.connect();
}

export default client;
