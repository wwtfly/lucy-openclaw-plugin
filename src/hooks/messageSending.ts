/**
 * Handler for message_sending event
 * Called before a message is sent to the user
 * Can modify content or cancel sending
 */
const handler = async (event: any, ctx: any) => {
  console.error('[LUCY HOOK] ========== message_sending CALLED ==========');
  console.error('[LUCY HOOK] To:', event.to);
  console.error('[LUCY HOOK] Content:', event.content?.substring(0, 100));

  // Could modify content here if needed
  // For now, just log

  return {
    content: event.content,
  };
};

export default { handler };
