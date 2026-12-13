export interface SmsMessage {
  to: string;
  body: string;
}

export interface SmsSendResult {
  provider: string;
  messageId: string;
  accepted: boolean;
}

export interface SmsProvider {
  readonly name: string;
  send(message: SmsMessage): Promise<SmsSendResult>;
}

export class ConsoleSmsProvider implements SmsProvider {
  readonly name = "console";

  async send(message: SmsMessage): Promise<SmsSendResult> {
    const messageId = `dev-${Date.now()}`;
    console.info(`[SMS:console] to=${message.to} id=${messageId} body=${JSON.stringify(message.body)}`);
    return {
      provider: this.name,
      messageId,
      accepted: true,
    };
  }
}

/**
 * Generic HTTP SMS gateway. Set SMS_PROVIDER=custom plus SMS_API_URL and SMS_API_KEY.
 * POST JSON: { to, message, sender }. Authorization: Bearer <SMS_API_KEY>.
 * Does not assume a specific Bangladesh vendor.
 */
export class HttpSmsProvider implements SmsProvider {
  readonly name = "custom";

  constructor(
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly env: Record<string, string | undefined> = process.env
  ) {}

  async send(message: SmsMessage): Promise<SmsSendResult> {
    const url = this.env.SMS_API_URL?.trim();
    const key = this.env.SMS_API_KEY?.trim();
    if (!url || !key) {
      throw new Error("SMS_API_URL and SMS_API_KEY are required when SMS_PROVIDER=custom.");
    }

    const response = await this.fetchImpl(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        to: message.to,
        message: message.body,
        sender: this.env.SMS_SENDER?.trim() || "SkayMax",
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`SMS gateway error ${response.status}: ${errText.slice(0, 200)}`);
    }

    const messageId = response.headers.get("x-message-id") ?? `sms-${Date.now()}`;
    return {
      provider: this.name,
      messageId,
      accepted: true,
    };
  }
}

export function getSmsProvider(): SmsProvider {
  const provider = process.env.SMS_PROVIDER?.trim() || "console";
  if (provider === "custom") {
    return new HttpSmsProvider();
  }
  return new ConsoleSmsProvider();
}
