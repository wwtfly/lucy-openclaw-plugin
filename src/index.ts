// Named exports for direct imports
export { default as messageReceivedHook } from './hooks/messageReceived.js';
export { default as beforeAgentStartHook } from './hooks/beforeAgentStart.js';
export { default as beforeToolCallHook } from './hooks/beforeToolCall.js';
export { default as messageSendingHook } from './hooks/messageSending.js';

export { LucyClient, getLucyClient } from './client/lucy-client.js';
export { FeishuClient, getFeishuClient, isFeishuEnabled } from './feishu/index.js';

export * from './types/index.js';
export { handleApprovalCallback } from './hooks/beforeToolCall.js';

// Import hooks for registration
import messageReceivedHook from './hooks/messageReceived.js';
import beforeAgentStartHook from './hooks/beforeAgentStart.js';
import beforeToolCallHook from './hooks/beforeToolCall.js';
import messageSendingHook from './hooks/messageSending.js';

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';

// Plugin definition for OpenClaw
const plugin = {
  id: 'lucy-hook',
  name: 'Lucy Hook',
  description: 'Lucy SuperBrain integration for OpenClaw',
  configSchema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      gatewayUrl: { type: 'string', default: 'http://localhost:8000' },
      agentId: { type: 'string', default: 'openclaw_agent' },
      strictMode: { type: 'boolean', default: true },
      timeout: { type: 'number', default: 30000 },
    },
  },
  register(api: OpenClawPluginApi) {
    // Register hooks using correct OpenClaw event names
    api.on('message_received', messageReceivedHook.handler, {
      priority: 100,
    });
    
    api.on('before_agent_start', beforeAgentStartHook.handler, {
      priority: 100,
    });
    
    api.on('before_tool_call', beforeToolCallHook.handler, {
      priority: 100,
    });
    
    api.on('message_sending', messageSendingHook.handler, {
      priority: 100,
    });
  },
};

export default plugin;
