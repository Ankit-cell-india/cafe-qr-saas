export interface SendMessageInput {
  toPhone: string;
  customerName: string;
  body: string;
  cafeName: string;
  triggerType: string;
}

export interface SendMessageResult {
  channel: 'WHATSAPP';
  status: 'SIMULATED' | 'SENT' | 'FAILED';
  providerMessageId: string;
  renderedBody: string;
}

export function personalizeMessage(
  template: string,
  customerName: string
): string {
  const firstName = customerName.trim().split(/\s+/)[0] || 'friend';
  return template.replace(/\{name\}/gi, firstName);
}

/**
 * Modular messaging gateway.
 * V1 runs in zero-config SIMULATED mode so campaigns work immediately.
 * To enable Meta WhatsApp Cloud API later, read WHATSAPP_ACCESS_TOKEN and
 * WHATSAPP_PHONE_NUMBER_ID here and POST to graph.facebook.com/v21.0/.../messages.
 */
export async function sendMessage(
  input: SendMessageInput
): Promise<SendMessageResult> {
  const renderedBody = personalizeMessage(input.body, input.customerName);

  // Simulated delivery for V1 MVP
  const providerMessageId = `sim_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  return {
    channel: 'WHATSAPP',
    status: 'SIMULATED',
    providerMessageId,
    renderedBody,
  };
}
