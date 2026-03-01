import { getLucyClient } from '../client/lucy-client.js';

/**
 * Handler for before_tool_call event
 * Called before a tool is executed
 * Can audit and block dangerous operations
 * Supports approval workflow for sensitive operations
 */
const handler = async (event: any, ctx: any) => {
  console.error('[LUCY HOOK] ========== before_tool_call CALLED ==========');
  console.error('[LUCY HOOK] Tool:', event.toolName);
  console.error('[LUCY HOOK] Params:', JSON.stringify(event.params));
  console.error('[LUCY HOOK] Agent:', ctx?.agentId);

  try {
    const lucy = getLucyClient();

    // Audit the tool call
    const auditResult = await lucy.audit({
      agent_id: ctx?.agentId || 'default',
      action: event.toolName,
      params: event.params,
    });

    console.error('[LUCY HOOK] Audit result:', auditResult.decision);

    // Handle different decision types
    if (auditResult.decision === 'REJECTED') {
      console.error('[LUCY HOOK] Tool call rejected!');
      return {
        block: true,
        blockReason: auditResult.reason || 'Blocked by Lucy',
      };
    }

    if (auditResult.decision === 'PENDING_APPROVAL') {
      console.error('[LUCY HOOK] Tool call pending approval:', auditResult.approval_id);
      return {
        block: true,
        blockReason: `操作需要审批: ${auditResult.reason}\n请等待董事长在飞书中审批。审批ID: ${auditResult.approval_id}`,
        requiresApproval: true,
        approvalId: auditResult.approval_id,
      };
    }

    if (auditResult.decision === 'WARNED') {
      console.error('[LUCY HOOK] Tool call warned:', auditResult.reason);
    }

    return {
      params: event.params,
    };
  } catch (error) {
    console.error('[LUCY HOOK] Error:', error);
    return {
      block: true,
      blockReason: 'Audit error',
    };
  }
};

// Export for use in other modules
export const handleApprovalCallback = async (params: any) => {
  console.error('[LUCY HOOK] Approval callback:', params);
};

export default { handler };
