import { getLucyClient } from '../client/lucy-client.js';

/**
 * Handler for message_received event
 * Called when a message is received from any channel (Feishu, etc.)
 */
const handler = async (event: any, ctx: any) => {
  console.error('[LUCY HOOK] ========== message_received CALLED ==========');
  console.error('[LUCY HOOK] From:', event.from);
  console.error('[LUCY HOOK] Content:', event.content?.substring(0, 100));
  console.error('[LUCY HOOK] Channel:', ctx?.channelId);
  console.error('[LUCY HOOK] Agent:', ctx?.agentId);
  
  // Try to call SuperBrain
  try {
    const lucy = getLucyClient();
    
    const cognitiveContext = await lucy.think({
      agent_id: ctx?.agentId || 'default',
      query: event.content,
    });
    
    console.error('[LUCY HOOK] Think result:', cognitiveContext.allowed ? 'ALLOWED' : 'BLOCKED');
    
    // Store context for later hooks
    if (cognitiveContext.related_facts?.length > 0) {
      (ctx as any).lucyContext = {
        memories: cognitiveContext.related_facts,
        persona: cognitiveContext.persona,
        global_rules: cognitiveContext.global_rules,
      };
    }
    
    if (cognitiveContext.alert) {
      (ctx as any).lucyAlert = cognitiveContext.alert;
    }
  } catch (error) {
    console.error('[LUCY HOOK] Error:', error);
  }
};

export default { handler };
