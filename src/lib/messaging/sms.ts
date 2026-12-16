export interface SmsSendResult {
  success: boolean;
  providerMessageId?: string;
  error?: string;
}

export function isSmsConfigured(): boolean {
  return Boolean(
    process.env.BEEM_API_KEY && process.env.BEEM_SECRET_KEY && process.env.BEEM_SENDER_ID,
  );
}

/**
 * Sends an SMS via Beem Africa's SMS API (https://apisms.beem.africa/v1/send).
 * Until BEEM_API_KEY, BEEM_SECRET_KEY, and BEEM_SENDER_ID are set, this
 * returns a "not configured" result instead of sending or throwing.
 */
export async function sendSms(to: string, message: string): Promise<SmsSendResult> {
  if (!isSmsConfigured()) {
    return { success: false, error: "not_configured" };
  }

  const apiKey = process.env.BEEM_API_KEY!;
  const secretKey = process.env.BEEM_SECRET_KEY!;
  const senderId = process.env.BEEM_SENDER_ID!;
  const auth = Buffer.from(`${apiKey}:${secretKey}`).toString("base64");

  try {
    const res = await fetch("https://apisms.beem.africa/v1/send", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        source_addr: senderId,
        encoding: 0,
        message,
        recipients: [{ recipient_id: 1, dest_addr: to }],
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok || data?.successful === false) {
      return { success: false, error: data?.message || `HTTP ${res.status}` };
    }

    return { success: true, providerMessageId: data?.request_id ? String(data.request_id) : undefined };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
