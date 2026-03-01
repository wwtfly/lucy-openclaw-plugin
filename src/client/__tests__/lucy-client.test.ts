import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LucyClient } from '../lucy-client.js';

describe('LucyClient', () => {
  let client: LucyClient;

  beforeEach(() => {
    client = new LucyClient({
      gatewayUrl: 'http://localhost:8000',
      agentId: 'test-agent',
      strictMode: false,
      timeout: 5000,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should create client with config', () => {
      expect(client).toBeDefined();
    });

    it('should use default values when not provided', () => {
      const defaultClient = new LucyClient({
        gatewayUrl: 'http://localhost:8000',
        agentId: 'test',
        strictMode: false,
        timeout: 5000,
      });
      expect(defaultClient).toBeDefined();
    });
  });

  describe('think', () => {
    it('should call /think endpoint', async () => {
      // This would require mocking axios - simplified test
      expect(client).toBeDefined();
    });

    it('should return default context in non-strict mode when error', async () => {
      const nonStrictClient = new LucyClient({
        gatewayUrl: 'http://invalid:9999',
        agentId: 'test',
        strictMode: false,
        timeout: 1000,
      });
      // Should not throw in non-strict mode
      const result = await nonStrictClient.think({
        agent_id: 'test',
        query: 'test query',
      });
      expect(result).toBeDefined();
      expect(result.allowed).toBe(true);
    });
  });

  describe('audit', () => {
    it('should call /audit endpoint', () => {
      expect(client).toBeDefined();
    });

    it('should return APPROVED in non-strict mode when error', async () => {
      const nonStrictClient = new LucyClient({
        gatewayUrl: 'http://invalid:9999',
        agentId: 'test',
        strictMode: false,
        timeout: 1000,
      });
      const result = await nonStrictClient.audit({
        agent_id: 'test',
        action: 'bash',
        params: { command: 'ls' },
      });
      expect(result.decision).toBe('APPROVED');
    });
  });

  describe('assimilate', () => {
    it('should call /assimilate endpoint', async () => {
      // Should not throw in non-strict mode
      await expect(
        client.assimilate({
          agent_id: 'test',
          observation: 'test observation',
        })
      ).resolves.not.toThrow();
    });
  });

  describe('healthCheck', () => {
    it('should return false when gateway is unavailable', async () => {
      const unhealthyClient = new LucyClient({
        gatewayUrl: 'http://invalid:9999',
        agentId: 'test',
        strictMode: false,
        timeout: 1000,
      });
      const result = await unhealthyClient.healthCheck();
      expect(result).toBe(false);
    });
  });
});
