export interface WhatsAppSendResult {
  success: boolean;
  providerMessageId?: string;
  error?: string;
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN);
}

/**
 * Sends a WhatsApp message via Meta's official WhatsApp Cloud API.
 *
 * Automated (business-initiated) WhatsApp messages must use a pre-approved
 * message template — freeform text only works inside a 24h window after the
 * customer messages you first. Configure the template name per message type
 * via WHATSAPP_TEMPLATE_INVITATION / WHATSAPP_TEMPLATE_EVENT_REMINDER /
 * WHATSAPP_TEMPLATE_CONTRIBUTION_REMINDER, matching whatever you create and
 * get approved in Meta Business Manager. `bodyParams` fills the template's
 * {{1}}, {{2}}, ... placeholders in order.
 *
 * Until WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN are set, this
 * returns a clearly-marked "not configured" result instead of sending or
 * throwing, so callers can log/surface that state without crashing.
 */
export async function sendWhatsAppTemplate(
  to: string,
  templateName: string,
  bodyParams: string[],
): Promise<WhatsAppSendResult> {
  if (!isWhatsAppConfigured()) {
    return { success: false, error: "not_configured" };
  }

  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const apiVersion = process.env.WHATSAPP_API_VERSION || "v20.0";
  const languageCode = process.env.WHATSAPP_TEMPLATE_LANG || "en_US";

  try {
    const res = await fetch(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "template",
          template: {
            name: templateName,
            language: { code: languageCode },
            components: [
              {
                type: "body",
                parameters: bodyParams.map((text) => ({ type: "text", text })),
              },
            ],
          },
        }),
      },
    );

    const data = await res.json();

    if (!res.ok) {
      return { success: false, error: data?.error?.message || `HTTP ${res.status}` };
    }

    return { success: true, providerMessageId: data?.messages?.[0]?.id };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
