import axios, { AxiosInstance } from 'axios';
import type {
  FeishuConfig,
  ApprovalRequest,
  FeishuCallback,
  FeishuNotification,
  FeishuSendMessageResponse,
} from '../types/index.js';

const FEISHU_API_BASE = 'https://open.feishu.cn/open-apis';

export class FeishuClient {
  private client: AxiosInstance;
  private config: FeishuConfig;
  private tenantAccessToken: string | null = null;
  private tokenExpireTime: number = 0;

  constructor(config: FeishuConfig) {
    this.config = config;
    this.client = axios.create({
      baseURL: FEISHU_API_BASE,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  private async getTenantAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.tenantAccessToken && now < this.tokenExpireTime) {
      return this.tenantAccessToken;
    }

    const response = await this.client.post('/auth/v3/tenant_access_token/internal', {
      app_id: this.config.appId,
      app_secret: this.config.appSecret,
    });

    if (response.data.code === 0) {
      const token = String(response.data.tenant_access_token);
      this.tenantAccessToken = token;
      this.tokenExpireTime = now + (response.data.expire - 300) * 1000;
      return token;
    }

    throw new Error(`Failed to get tenant access token: ${response.data.msg}`);
  }

  private async getAuthHeader(): Promise<Record<string, string>> {
    const token = await this.getTenantAccessToken();
    return { Authorization: `Bearer ${token}` };
  }

  async sendApprovalCard(request: ApprovalRequest): Promise<string> {
    const header = {
      title: { tag: 'plain_text', content: '🔐 操作审批请求' },
      template: 'red',
    };

    const paramsStr = JSON.stringify(request.params, null, 2).substring(0, 500);

    const elements = [
      {
        tag: 'div',
        text: {
          tag: 'lark_md',
          content: `**工具:** ${request.toolName}\n**请求者:** ${request.requesterName || request.requesterId}\n**原因:** ${request.reason || '未提供'}`,
        },
      },
      {
        tag: 'div',
        text: { tag: 'lark_md', content: `**参数:**\n\`\`\`\n${paramsStr}\n\`\`\`` },
      },
      {
        tag: 'action',
        actions: [
          {
            tag: 'button',
            text: { tag: 'plain_text', content: '✅ 批准' },
            type: 'primary',
            value: { action: 'approve', approval_id: request.approvalId },
          },
          {
            tag: 'button',
            text: { tag: 'plain_text', content: '❌ 拒绝' },
            type: 'danger',
            value: { action: 'reject', approval_id: request.approvalId },
          },
        ],
      },
      {
        tag: 'div',
        text: { tag: 'lark_md', content: `⏱️ 请在 ${Math.floor(request.timeout / 60000)} 分钟内审批，超时自动拒绝` },
      },
    ];

    const card = { config: { wide_screen_mode: true }, header, elements };
    return this.sendMessage(request.chatId, { msg_type: 'interactive', card: JSON.stringify(card) });
  }

  async sendMessage(chatId: string, content: unknown): Promise<string> {
    const headers = await this.getAuthHeader();
    const response = await this.client.post<FeishuSendMessageResponse>(
      `/im/v1/messages?receive_id_type=chat_id`,
      { receive_id: chatId, content: JSON.stringify(content) },
      { headers }
    );

    if (response.data.code === 0 && response.data.data) {
      return response.data.data.message_id;
    }
    throw new Error(`Failed to send message: ${response.data.msg}`);
  }

  async sendNotification(notification: FeishuNotification): Promise<string> {
    return this.sendMessage(notification.chatId, { text: notification.message });
  }

  async sendRichNotification(
    chatId: string,
    title: string,
    message: string,
    template: 'red' | 'blue' | 'green' | 'grey' | 'gold' = 'blue'
  ): Promise<string> {
    const card = {
      config: { wide_screen_mode: true },
      header: { title: { tag: 'plain_text', content: title }, template },
      elements: [{ tag: 'div', text: { tag: 'lark_md', content: message } }],
    };
    return this.sendMessage(chatId, { msg_type: 'interactive', card: JSON.stringify(card) });
  }

  handleCallback(callback: FeishuCallback): { valid: boolean; action?: string; approvalId?: string; userId?: string } {
    if (this.config.verificationToken && callback.token !== this.config.verificationToken) {
      return { valid: false };
    }

    if (callback.type === 'url_verification') {
      return { valid: true };
    }

    if (callback.type === 'event_callback' && callback.event) {
      const event = callback.event;
      if (event.type === 'interactive_card' && event.action) {
        const action = event.action;
        const value = action.value || {};
        return {
          valid: true,
          action: String(value.action),
          approvalId: String(value.approval_id),
          userId: action.user_id,
        };
      }
    }

    return { valid: false };
  }

  async updateApprovalMessage(messageId: string, approved: boolean, approverName?: string): Promise<void> {
    const status = approved ? '✅ 已批准' : '❌ 已拒绝';
    const template = approved ? 'green' : 'red';

    const card = {
      config: { wide_screen_mode: true },
      header: { title: { tag: 'plain_text', content: `审批${approved ? '通过' : '拒绝'}` }, template },
      elements: [{ tag: 'div', text: { tag: 'lark_md', content: `**审批人:** ${approverName || 'Unknown'}\n**状态:** ${status}` } }],
    };

    try {
      const headers = await this.getAuthHeader();
      await this.client.patch(`/im/v1/messages/${messageId}`, { content: JSON.stringify({ msg_type: 'interactive', card: JSON.stringify(card) }) }, { headers });
    } catch (error) {
      console.error('Failed to update approval message:', error);
    }
  }

  async getUserInfo(userId: string): Promise<{ name: string; avatar?: string }> {
    try {
      const headers = await this.getAuthHeader();
      const response = await this.client.get(`/contact/v3/users/${userId}`, { headers });
      if (response.data.code === 0 && response.data.data) {
        return { name: String(response.data.data.name), avatar: response.data.data.avatar?.avatar_origin };
      }
      return { name: userId };
    } catch {
      return { name: userId };
    }
  }

  async isChairman(userId: string): Promise<boolean> {
    return !!this.config.chairmanUserId && userId === this.config.chairmanUserId;
  }
}

let feishuClientInstance: FeishuClient | null = null;

export function getFeishuClient(config?: Partial<FeishuConfig>): FeishuClient | null {
  if (!feishuClientInstance) {
    const defaultConfig: FeishuConfig = {
      enabled: process.env.FEISHU_ENABLED !== 'false',
      appId: process.env.FEISHU_APP_ID || '',
      appSecret: process.env.FEISHU_APP_SECRET || '',
      chairmanUserId: process.env.FEISHU_CHAIRMAN_USER_ID || '',
      verificationToken: process.env.FEISHU_VERIFICATION_TOKEN,
      encryptKey: process.env.FEISHU_ENCRYPT_KEY,
    };

    const mergedConfig = { ...defaultConfig, ...config };
    if (!mergedConfig.enabled || !mergedConfig.appId || !mergedConfig.appSecret) {
      return null;
    }

    feishuClientInstance = new FeishuClient(mergedConfig);
  }

  return feishuClientInstance;
}

export function isFeishuEnabled(): boolean {
  return !!(process.env.FEISHU_ENABLED && process.env.FEISHU_APP_ID && process.env.FEISHU_APP_SECRET);
}
