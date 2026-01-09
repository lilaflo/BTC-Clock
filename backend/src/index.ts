import Fastify from 'fastify';
import cors from '@fastify/cors';
import redis from './init.js';

const fastify = Fastify({
  logger: true
});

await fastify.register(cors, {
  origin: '*',
  methods: ['GET']
});

fastify.log.info('Server ready');

// Get BTC price history for a currency
fastify.get('/', async (request, reply) => {
  const { symbol } = request.query as { symbol?: string };

  if (!symbol) {
    return reply.code(400).send({ error: 'symbol query parameter required' });
  }

  try {
    const prices = await redis.zRange(`history:${symbol}`, 0, 99, { REV: true });
    return reply.send(prices.map((item) => JSON.parse(item)));
  } catch (error) {
    fastify.log.error(error);
    return reply.code(500).send({ error: 'Internal Server Error' });
  }
});

const start = async () => {
  try {
    await fastify.listen({ port: 3000, host: '0.0.0.0' });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
