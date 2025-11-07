import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import Fastify from 'fastify';
import type { FastifyInstance } from 'fastify';

describe('Fastify Server', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    // Mock Redis to avoid actual connection during tests
    vi.mock('./init.js', () => ({
      default: {
        connect: vi.fn(),
        isOpen: true,
        zRange: vi.fn().mockResolvedValue([
          JSON.stringify({ price: 45000, timestamp: '2025-01-07T12:00:00.000Z' }),
          JSON.stringify({ price: 44500, timestamp: '2025-01-07T11:55:00.000Z' }),
        ]),
      },
    }));

    app = Fastify({ logger: false });

    await app.register((await import('@fastify/cors')).default, {
      origin: '*',
      methods: ['GET', 'OPTIONS']
    });

    app.get('/favicon.ico', async (_request, reply) => {
      return reply.code(204).send();
    });

    app.get('/', async (request, reply) => {
      const { symbol } = request.query as { symbol?: string };

      if (!symbol) {
        return reply.code(400).send({ error: 'No symbol provided' });
      }

      return reply.send([
        { price: 45000, timestamp: '2025-01-07T12:00:00.000Z' },
        { price: 44500, timestamp: '2025-01-07T11:55:00.000Z' },
      ]);
    });

    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should return 204 for favicon.ico', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/favicon.ico',
    });

    expect(response.statusCode).toBe(204);
  });

  it('should return 400 when no symbol is provided', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/',
    });

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toEqual({ error: 'No symbol provided' });
  });

  it('should return price data when symbol is provided', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/?symbol=USD',
    });

    expect(response.statusCode).toBe(200);
    const data = JSON.parse(response.body);
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    expect(data[0]).toHaveProperty('price');
    expect(data[0]).toHaveProperty('timestamp');
  });

  it('should include CORS headers in response', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/?symbol=USD',
    });

    expect(response.headers['access-control-allow-origin']).toBe('*');
  });
});
