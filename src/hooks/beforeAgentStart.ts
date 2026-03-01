import { getLucyClient } from '../client/lucy-client.js';

/**
 * Handler for before_agent_start event
 * Called before agent starts processing a message
 * Can modify prompt/context and block execution
 */
const handler = async (event: any, ctx: any) => {
  console.error('[LUCY HOOK] ========== before_agent_start CALLED ==========');
  console.error('[LUCY HOOK] Prompt:', event.prompt?.substring(0, 100));
  console.error('[LUCY HOOK] Channel:', ctx?.channelId);
  console.error('[LUCY HOOK] Agent:', ctx?.agentId);
  
  try {
    const lucy = getLucyClient();
    
    // Get cognitive context from Lucy
    const cognitiveContext = await lucy.think({
      agent_id: ctx?.agentId || 'default',
      query: event.prompt,
    });
    
    console.error('[LUCY HOOK] Think result:', cognitiveContext.allowed ? 'ALLOWED' : 'BLOCKED');
    
    const result: any = {};
    
    // Add memories to system prompt if available
    if (cognitiveContext.related_facts?.length > 0) {
      const memoriesText = cognitiveContext.related_facts
        .map((fact: any) => `- ${fact.memory}`)
        .join('\n');
      
      result.prependContext = `\n[Lucy Memories]\n${memoriesText}\n`;
    }
    
    // Block if not allowed
    if (!cognitiveContext.allowed) {
      console.error('[LUCY HOOK] Blocking agent execution!');
      return {
        systemPrompt: `Message blocked by Lucy: ${cognitiveContext.alert?.message || 'Blocked'}`,
      };
    }
    
    return result;
  } catch (error) {
    console.error('[LUCY HOOK] Error:', error);
  }
};

export default { handler };
