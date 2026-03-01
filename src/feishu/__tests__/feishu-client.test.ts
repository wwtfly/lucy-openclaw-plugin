import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FeishuClient } from '../feishu-client.js';

describe('FeishuClient', () => {
  let client: FeishuClient;

  beforeEach(() => {
    client = new FeishuClient({
      enabled: true,
      appId: 'test-app-id',
      appSecret: 'test-app-secret',
      chairmanUserId: 'chairman-123',
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should create client with config', () => {
      expect(client).toBeDefined();
    });
  });

  describe('handleCallback', () => {
    it('should return valid for url_verification', () => {
      const result = client.handleCallback({
        type: 'url_verification',
        token: 'test-token',
        challenge: 'test-challenge',
      });
      expect(result.valid).toBe(true);
    });

    it('should return invalid when token mismatch', () => {
      const clientWithToken = new FeishuClient({
        enabled: true,
        appId: 'test',
        appSecret: 'test',
        chairmanUserId: '',
        verificationToken: 'correct-token',
      });

      const result = clientWithToken.handleCallback({
        type: 'url_verification',
        token: 'wrong-token',
      });
      expect(result.valid).toBe(false);
    });

    it('should parse interactive card action', () => {
      const result = client.handleCallback({
        type: 'event_callback',
        token: 'test-token',
        event: {
          type: 'interactive_card',
          action: {
            action_id: 'button_click',
            user_id: 'user-123',
            value: {
              action: 'approve',
              approval_id: 'approval-123',
            },
          },
        },
      });
      expect(result.valid).toBe(true);
      expect(result.action).toBe('approve');
      expect(result.approvalId).toBe('approval-123');
      expect(result.userId).toBe('user-123');
    });
  });

  describe('isChairman', () => {
    it('should return true when user is chairman', async () => {
      const result = await client.isChairman('chairman-123');
      expect(result).toBe(true);
    });

    it('should return false when user is not chairman', async () => {
      const result = await client.isChairman('other-user');
      expect(result).toBe(false);
    });

    it('should return false when chairmanUserId is not set', async () => {
      const clientNoChairman = new FeishuClient({
        enabled: true,
        appId: 'test',
        appSecret: 'test',
        chairmanUserId: '',
      });
      const result = await clientNoChairman.isChairman('any-user');
      expect(result).toBe(false);
    });
  });
});
