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

export function getSmsProvider(): SmsProvider {
  // Real gateway provider will be wired in Phase 5 when SMS_API_KEY & vendor are confirmed.
  return new ConsoleSmsProvider();
}
