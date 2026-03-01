import { describe, it, expect, vi } from 'vitest';

describe('Hooks', () => {
  describe('messageReceived', () => {
    it('should export hook module', async () => {
      const hook = await import('../messageReceived.js');
      expect(hook.default).toBeDefined();
      expect(hook.default.handler).toBeDefined();
    });
  });

  describe('beforeAgentStart', () => {
    it('should export hook module', async () => {
      const hook = await import('../beforeAgentStart.js');
      expect(hook.default).toBeDefined();
      expect(hook.default.handler).toBeDefined();
    });
  });

  describe('beforeToolCall', () => {
    it('should export hook module', async () => {
      const hook = await import('../beforeToolCall.js');
      expect(hook.default).toBeDefined();
      expect(hook.default.handler).toBeDefined();
    });

    it('should export handleApprovalCallback', async () => {
      const hook = await import('../beforeToolCall.js');
      expect(hook.handleApprovalCallback).toBeDefined();
      expect(typeof hook.handleApprovalCallback).toBe('function');
    });
  });

  describe('messageSending', () => {
    it('should export hook module', async () => {
      const hook = await import('../messageSending.js');
      expect(hook.default).toBeDefined();
      expect(hook.default.handler).toBeDefined();
    });
  });
});
