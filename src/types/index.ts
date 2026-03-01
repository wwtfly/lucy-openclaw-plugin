export interface LucyConfig {
  gatewayUrl: string;
  agentId: string;
  strictMode: boolean;
  timeout: number;
  feishu?: FeishuConfig;
}

export interface FeishuConfig {
  enabled: boolean;
  appId: string;
  appSecret: string;
  chairmanUserId: string;
  verificationToken?: string;
  encryptKey?: string;
}

export interface CognitiveContext {
  timestamp: string;
  persona: string;
  global_rules: string;
  related_facts: string[];
  time_context: string;
  allowed: boolean;
  alert?: {
    type: string;
    message: string;
    severity: string;
  };
  feishu?: FeishuContext;
}

export interface FeishuContext {
  message_id: string;
  chat_id: string;
  user_id: string;
  chat_type: string;
  sender_name?: string;
  is_chairman?: boolean;
}

export interface AuditResult {
  decision: 'APPROVED' | 'REJECTED' | 'WARNED' | 'PENDING_APPROVAL';
  reason?: string;
  threat_type?: string;
  severity?: string;
  matched_keywords?: string[];
  approval_id?: string;
}

export interface MultimodalContent {
  content_type: string;
  url: string;
  filename?: string;
  file_size?: number;
  base64?: string;
}

export interface ThinkRequest {
  agent_id: string;
  query: string;
  feishu_message_id?: string;
  feishu_chat_id?: string;
  feishu_user_id?: string;
  feishu_chat_type?: string;
  mode?: 'normal' | 'deep' | 'review';
  multimodal?: MultimodalContent[];
}

export interface AuditRequest {
  agent_id: string;
  action: string;
  params: Record<string, unknown>;
  feishu?: {
    message_id?: string;
    chat_id?: string;
    user_id?: string;
    is_chairman?: boolean;
  };
  require_approval?: boolean;
}

export interface AssimilateRequest {
  agent_id: string;
  observation: string;
  task_result?: string;
  learned_lesson?: string;
}

export interface Session {
  id: string;
  agentId: string;
  get(key: string): unknown;
  set(key: string, value: unknown): void;
}

export interface Message {
  content: string;
  id?: string;
  sender?: {
    id: string;
    name?: string;
  };
  channel?: {
    id: string;
    platform?: string;
    type?: string;
  };
  blocked?: boolean;
  blockedReason?: string;
}

export interface Response {
  content: string;
}

export interface ToolCall {
  name: string;
  parameters: Record<string, unknown>;
  blocked?: boolean;
  result?: unknown;
}

export interface ToolResult {
  error?: string;
  [key: string]: unknown;
}

export interface HookContext {
  session: Session;
  message: Message;
  response?: Response;
  toolCall?: ToolCall;
  toolResult?: ToolResult;
}

export type HookFunction = (ctx: HookContext, next: () => Promise<void>) => Promise<void>;

export interface HookModule {
  name: string;
  hooks: {
    onMessageReceived?: HookFunction;
    beforeAgentRun?: HookFunction;
    onToolCall?: HookFunction;
    beforeMessageSend?: HookFunction;
  };
}

// ============ Feishu Types ============

export interface ApprovalRequest {
  approvalId: string;
  toolName: string;
  params: Record<string, unknown>;
  reason?: string;
  requesterId: string;
  requesterName?: string;
  chatId: string;
  timeout: number;
}

export interface ApprovalCard {
  approvalId: string;
  header: {
    title: string;
    template: string;
  };
  elements: ApprovalCardElement[];
}

export interface ApprovalCardElement {
  tag: string;
  text?: {
    content: string;
    tag: string;
  };
  actions?: ApprovalAction[];
}

export interface ApprovalAction {
  tag: string;
  text?: {
    content: string;
    tag: string;
  };
  url?: string;
  type: string;
  value?: Record<string, unknown>;
}

export interface FeishuCallback {
  type: string;
  token?: string;
  challenge?: string;
  event?: FeishuEvent;
}

export interface FeishuEvent {
  type: string;
  message?: FeishuMessage;
  action?: FeishuAction;
}

export interface FeishuMessage {
  message_id: string;
  chat_id: string;
  user_id: string;
  content: string;
}

export interface FeishuAction {
  action_id: string;
  user_id: string;
  option?: string;
  value?: Record<string, unknown>;
}

export interface FeishuNotification {
  chatId: string;
  userId?: string;
  message: string;
  msgType?: string;
}

export interface FeishuSendMessageResponse {
  code: number;
  msg: string;
  data?: {
    message_id: string;
  };
}

export interface FeishuUploadImageResponse {
  code: number;
  msg: string;
  data?: {
    image_key: string;
  };
}
