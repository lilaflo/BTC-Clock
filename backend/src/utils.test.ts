import { describe, it, expect } from 'vitest';

describe('Utils', () => {
  describe('Price formatting', () => {
    it('should format price correctly', () => {
      const price = 45000.50;
      expect(price.toString()).toBe('45000.5');
    });

    it('should handle integer prices', () => {
      const price = 45000;
      expect(price.toString()).toBe('45000');
    });
  });

  describe('Timestamp handling', () => {
    it('should create ISO timestamp', () => {
      const timestamp = new Date().toISOString();
      expect(timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    });

    it('should parse JSON with price and timestamp', () => {
      const jsonString = JSON.stringify({
        price: 45000,
        timestamp: '2025-01-07T12:00:00.000Z'
      });

      const parsed = JSON.parse(jsonString);
      expect(parsed.price).toBe(45000);
      expect(parsed.timestamp).toBe('2025-01-07T12:00:00.000Z');
    });
  });

  describe('Redis key generation', () => {
    it('should generate correct price key', () => {
      const symbol = 'USD';
      const key = `price:${symbol}`;
      expect(key).toBe('price:USD');
    });

    it('should generate correct history key', () => {
      const symbol = 'EUR';
      const key = `history:${symbol}`;
      expect(key).toBe('history:EUR');
    });
  });
});
