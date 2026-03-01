import axios, { AxiosInstance, AxiosError } from 'axios';
import type {
  LucyConfig,
  CognitiveContext,
  AuditResult,
  ThinkRequest,
  AuditRequest,
  AssimilateRequest,
} from '../types/index.js';

export class LucyClient {
  private client: AxiosInstance;
  private config: LucyConfig;

  constructor(config: LucyConfig) {
    this.config = config;
    this.client = axios.create({
      baseURL: config.gatewayUrl,
      timeout: config.timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async think(request: ThinkRequest): Promise<CognitiveContext> {
    try {
      const response = await this.client.get('/think', { params: request });
      return response.data;
    } catch (error) {
      if (this.config.strictMode) {
        throw new Error(this.formatError('think', error));
      }
      return this.defaultContext();
    }
  }

  async audit(request: AuditRequest): Promise<AuditResult> {
    try {
      const response = await this.client.post('/audit', request);
      return response.data;
    } catch (error) {
      if (this.config.strictMode) {
        return {
          decision: 'REJECTED',
          reason: `Lucy unavailable in strict mode: ${this.formatError('audit', error)}`,
        };
      }
      return { decision: 'APPROVED' };
    }
  }

  async assimilate(request: AssimilateRequest): Promise<void> {
    try {
      await this.client.post('/assimilate', request);
    } catch (error) {
      if (this.config.strictMode) {
        throw new Error(this.formatError('assimilate', error));
      }
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/health');
      return response.data.status === 'healthy';
    } catch {
      return false;
    }
  }

  /**
   * Get approval status by ID
   */
  async getApprovalStatus(approvalId: string): Promise<{
    status: string;
    approval_id: string;
    action?: string;
    params?: Record<string, unknown>;
    decided_at?: string;
    decided_by?: string;
  }> {
    try {
      const response = await this.client.get(`/approval/${approvalId}`);
      return response.data;
    } catch (error) {
      return {
        status: 'error',
        approval_id: approvalId,
      };
    }
  }

  /**
   * Wait for approval with polling
   * Returns 'approved', 'rejected', or 'timeout'
   */
  async waitForApproval(
    approvalId: string,
    timeoutMs: number = 120000,
    pollIntervalMs: number = 3000
  ): Promise<{ status: 'approved' | 'rejected' | 'timeout' | 'error'; data?: any }> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
      try {
        const status = await this.getApprovalStatus(approvalId);

        if (status.status === 'approve') {
          return { status: 'approved', data: status };
        }
        if (status.status === 'reject') {
          return { status: 'rejected', data: status };
        }

        // Still pending, wait and poll again
        await new Promise(resolve => setTimeout(resolve, pollIntervalMs));
      } catch (error) {
        return { status: 'error' };
      }
    }

    return { status: 'timeout' };
  }

  private formatError(operation: string, error: unknown): string {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      if (axiosError.code === 'ECONNREFUSED') {
        return `Connection refused to Lucy gateway at ${this.config.gatewayUrl}`;
      }
      if (axiosError.code === 'ETIMEDOUT') {
        return `Timeout connecting to Lucy gateway`;
      }
      return `Lucy ${operation} failed: ${axiosError.message}`;
    }
    return `Lucy ${operation} failed: ${String(error)}`;
  }

  private defaultContext(): CognitiveContext {
    return {
      timestamp: new Date().toISOString(),
      persona: 'fallback',
      global_rules: '',
      related_facts: [],
      time_context: '',
      allowed: true,
    };
  }
}

let clientInstance: LucyClient | null = null;

export function getLucyClient(config?: Partial<LucyConfig>): LucyClient {
  if (!clientInstance) {
    const defaultConfig: LucyConfig = {
      gatewayUrl: process.env.LUCY_GATEWAY_URL || 'http://localhost:8000',
      agentId: process.env.AGENT_ID || 'openclaw_agent',
      strictMode: process.env.LUCY_STRICT_MODE !== 'false',
      timeout: parseInt(process.env.LUCY_TIMEOUT || '30000', 10),
    };
    clientInstance = new LucyClient({ ...defaultConfig, ...config });
  }
  return clientInstance;
}
