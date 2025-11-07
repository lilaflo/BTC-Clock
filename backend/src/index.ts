import Fastify from 'fastify';
import cors from '@fastify/cors';
import redis from './init.js';

const fastify = Fastify({
  logger: true
});

// Register CORS
await fastify.register(cors, {
  origin: '*',
  methods: ['GET', 'OPTIONS']
});

// Connect to Redis
await redis.connect();
fastify.log.info('Web server connected to Redis');

// Health check endpoint
fastify.get('/favicon.ico', async (_request, reply) => {
  return reply.code(204).send();
});

// Main price endpoint
fastify.get('/', async (request, reply) => {
  const { symbol } = request.query as { symbol?: string };

  if (!symbol) {
    return reply.code(400).send({ error: 'No symbol provided' });
  }

  try {
    if (!redis.isOpen) {
      fastify.log.warn('Redis connection lost, attempting to reconnect...');
      await redis.connect();
    }

    // Get historical prices
    const prices = await redis.zRange(`history:${symbol}`, 0, 99, {
      REV: true, // Get in reverse order (newest first)
    });

    const formattedPrices = prices.map((item) => JSON.parse(item));

    return reply.send(formattedPrices);
  } catch (error) {
    fastify.log.error({ err: error }, 'Error fetching prices');
    return reply.code(500).send({ error: 'Internal Server Error' });
  }
});

// Start server
const start = async () => {
  try {
    await fastify.listen({ port: 3000, host: '0.0.0.0' });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
