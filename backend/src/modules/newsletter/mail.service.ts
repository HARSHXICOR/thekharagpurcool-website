import { Injectable, Logger } from '@nestjs/common';
import type { EmailContent } from './newsletter-emails';

export type OutgoingEmail = EmailContent & { to: string; headers?: Record<string, string> };

/** Sends email through Resend. With ENABLE_REAL_EMAILS off (or no key) it only logs. */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  private get config() {
    const apiKey = process.env.RESEND_API_KEY;
    const live = process.env.ENABLE_REAL_EMAILS === 'true' && !!apiKey && apiKey !== 'mock-resend-key';
    const sender = process.env.SENDER_EMAIL || 'onboarding@resend.dev';
    return { apiKey, live, from: `The Kharagpur Wala <${sender}>` };
  }

  private body(email: OutgoingEmail) {
    return {
      from: this.config.from,
      to: [email.to],
      subject: email.subject,
      html: email.html,
      text: email.text,
      ...(email.headers ? { headers: email.headers } : {}),
    };
  }

  async send(email: OutgoingEmail): Promise<boolean> {
    return (await this.sendBatch([email])) === 1;
  }

  /** Sends in groups of 100 (Resend's batch limit). Returns how many were accepted. */
  async sendBatch(emails: OutgoingEmail[]): Promise<number> {
    const { apiKey, live } = this.config;
    if (!live) {
      this.logger.log(`[dry run] would send ${emails.length} email(s): "${emails[0]?.subject ?? ''}"`);
      return emails.length;
    }
    let accepted = 0;
    for (let i = 0; i < emails.length; i += 100) {
      const chunk = emails.slice(i, i + 100);
      const single = chunk.length === 1;
      try {
        const response = await fetch(`https://api.resend.com/emails${single ? '' : '/batch'}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(single ? this.body(chunk[0]) : chunk.map((e) => this.body(e))),
        });
        if (response.ok) accepted += chunk.length;
        else this.logger.error(`Resend refused ${chunk.length} email(s): ${response.status} ${await response.text()}`);
      } catch (error) {
        this.logger.error(`Resend request failed: ${String(error)}`);
      }
      if (i + 100 < emails.length) await new Promise((r) => setTimeout(r, 600)); // stay under Resend's rate limit
    }
    return accepted;
  }
}
