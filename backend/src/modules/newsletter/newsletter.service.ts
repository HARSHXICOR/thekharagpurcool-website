import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SubscribeDto } from './dto/subscribe.dto';
import { MailService, OutgoingEmail } from './mail.service';
import { confirmEmail, newPostEmail, welcomeEmail } from './newsletter-emails';
import { signNewsletterToken, verifyNewsletterToken } from './newsletter-tokens';

/** Same reply whatever the state of the address, so the form can't be used to check who is subscribed. */
const SUBSCRIBE_REPLY = {
  success: true,
  message: 'Almost done! Check your inbox and click the link to confirm your subscription.',
};

const IP_WINDOW_MS = 10 * 60 * 1000;
const IP_LIMIT = 5;
const CONFIRM_RESEND_MS = 2 * 60 * 1000;

@Injectable()
export class NewsletterService {
  private readonly logger = new Logger(NewsletterService.name);
  private readonly attempts = new Map<string, number[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  private origin() {
    return (process.env.FRONTEND_ORIGIN || 'https://thekharagpurwala.com').replace(/\/+$/, '');
  }

  private links(subscriberId: string) {
    const origin = this.origin();
    const unsubscribeToken = signNewsletterToken('unsubscribe', subscriberId);
    return {
      confirm: `${origin}/newsletter/confirm?token=${encodeURIComponent(signNewsletterToken('confirm', subscriberId))}`,
      unsubscribePage: `${origin}/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`,
      // RFC 8058 one-click unsubscribe (Gmail / Yahoo "Unsubscribe" button).
      unsubscribeOneClick: `${origin}/api/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`,
    };
  }

  private unsubscribeHeaders(subscriberId: string) {
    const { unsubscribeOneClick } = this.links(subscriberId);
    return {
      'List-Unsubscribe': `<${unsubscribeOneClick}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    };
  }

  /** Simple in-memory limit: 5 sign-ups per IP per 10 minutes. */
  private allowIp(ip: string) {
    const now = Date.now();
    const recent = (this.attempts.get(ip) ?? []).filter((t) => now - t < IP_WINDOW_MS);
    if (recent.length >= IP_LIMIT) return false;
    recent.push(now);
    this.attempts.set(ip, recent);
    if (this.attempts.size > 10_000) this.attempts.clear();
    return true;
  }

  async subscribe(dto: SubscribeDto, ip: string) {
    if (dto.website) return SUBSCRIBE_REPLY; // honeypot filled: quietly ignore the bot
    if (!this.allowIp(ip)) {
      throw new ConflictException('Too many attempts. Please try again in a few minutes.');
    }

    const email = dto.email;
    const existing = await this.prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (existing?.status === 'subscribed') return SUBSCRIBE_REPLY;
    if (
      existing?.status === 'pending' &&
      existing.confirmEmailSentAt &&
      Date.now() - existing.confirmEmailSentAt.getTime() < CONFIRM_RESEND_MS
    ) {
      return SUBSCRIBE_REPLY; // a confirmation email went out moments ago
    }

    const subscriber = await this.prisma.newsletterSubscriber.upsert({
      where: { email },
      update: { status: 'pending', source: dto.source || 'website', unsubscribedAt: null },
      create: { email, status: 'pending', source: dto.source || 'website' },
    });

    const content = confirmEmail(this.links(subscriber.id).confirm);
    const sent = await this.mail.send({ to: email, ...content });
    if (sent) {
      await this.prisma.newsletterSubscriber.update({
        where: { id: subscriber.id },
        data: { confirmEmailSentAt: new Date() },
      });
    } else {
      this.logger.warn(`Confirmation email to subscriber ${subscriber.id} was not accepted by the mail provider`);
    }
    return SUBSCRIBE_REPLY;
  }

  async confirm(token: string) {
    const id = verifyNewsletterToken('confirm', token);
    const subscriber = id ? await this.prisma.newsletterSubscriber.findUnique({ where: { id } }) : null;
    if (!subscriber) throw new BadRequestException('This confirmation link is not valid. Please subscribe again.');
    if (subscriber.status === 'subscribed') {
      return { success: true, message: 'Your subscription is already confirmed.' };
    }
    if (subscriber.status === 'unsubscribed') {
      throw new BadRequestException('You unsubscribed from this list. Subscribe again on the blog to rejoin.');
    }

    await this.prisma.newsletterSubscriber.update({
      where: { id: subscriber.id },
      data: { status: 'subscribed', confirmedAt: new Date(), unsubscribedAt: null },
    });
    const links = this.links(subscriber.id);
    await this.mail.send({
      to: subscriber.email,
      ...welcomeEmail(`${this.origin()}/blog`, links.unsubscribePage),
      headers: this.unsubscribeHeaders(subscriber.id),
    });
    return { success: true, message: "You're subscribed! We'll email you when we publish a new article." };
  }

  async unsubscribe(token: string) {
    const id = verifyNewsletterToken('unsubscribe', token);
    const subscriber = id ? await this.prisma.newsletterSubscriber.findUnique({ where: { id } }) : null;
    if (!subscriber) throw new BadRequestException('This unsubscribe link is not valid.');
    if (subscriber.status !== 'unsubscribed') {
      await this.prisma.newsletterSubscriber.update({
        where: { id: subscriber.id },
        data: { status: 'unsubscribed', unsubscribedAt: new Date() },
      });
    }
    return { success: true, message: "You've been unsubscribed. You won't get any more emails from us." };
  }

  // ---------------------------------------------------------------- admin

  async listSubscribers() {
    const subscribers = await this.prisma.newsletterSubscriber.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, email: true, status: true, source: true, createdAt: true, confirmedAt: true, unsubscribedAt: true },
    });
    const counts = { subscribed: 0, pending: 0, unsubscribed: 0 } as Record<string, number>;
    for (const s of subscribers) counts[s.status] = (counts[s.status] ?? 0) + 1;
    return { counts, subscribers };
  }

  /** Permanently removes an address, e.g. when someone asks for their data to be deleted. */
  async removeSubscriber(id: string) {
    const result = await this.prisma.newsletterSubscriber.deleteMany({ where: { id } });
    if (result.count === 0) throw new NotFoundException('Subscriber not found');
    return { deleted: true };
  }

  async subscriberCount() {
    return this.prisma.newsletterSubscriber.count({ where: { status: 'subscribed' } });
  }

  /**
   * Emails a published post to every confirmed subscriber, once. The post is claimed
   * first so a double click can't send it twice; sending then continues in the background.
   */
  async sendPost(postId: string) {
    const post = await this.prisma.blogPost.findFirst({ where: { id: postId, deletedAt: null } });
    if (!post) throw new NotFoundException('Post not found');
    if (post.status !== 'published') throw new BadRequestException('Publish the post before emailing it.');

    const recipients = await this.prisma.newsletterSubscriber.findMany({
      where: { status: 'subscribed' },
      select: { id: true, email: true },
    });
    if (recipients.length === 0) throw new BadRequestException('There are no confirmed subscribers yet.');

    const claimed = await this.prisma.blogPost.updateMany({
      where: { id: postId, newsletterSentAt: null },
      data: { newsletterSentAt: new Date(), newsletterStatus: 'sending', newsletterRecipients: recipients.length },
    });
    if (claimed.count === 0) throw new ConflictException('This post has already been emailed to subscribers.');

    const origin = this.origin();
    const imageUrl = post.featuredImageUrl
      ? post.featuredImageUrl.startsWith('/') ? `${origin}${post.featuredImageUrl}` : post.featuredImageUrl
      : null;
    const emails: OutgoingEmail[] = recipients.map((r) => ({
      to: r.email,
      ...newPostEmail(
        { title: post.title, excerpt: post.excerpt, url: `${origin}/blog/${post.slug}`, imageUrl },
        this.links(r.id).unsubscribePage,
      ),
      headers: this.unsubscribeHeaders(r.id),
    }));

    const sending = this.mail
      .sendBatch(emails)
      .then((accepted) =>
        this.prisma.blogPost.update({
          where: { id: postId },
          data: { newsletterStatus: accepted === emails.length ? 'sent' : 'failed', newsletterRecipients: accepted },
        }),
      )
      .catch((error) => this.logger.error(`Newsletter send for post ${postId} failed: ${String(error)}`));
    // Serverless functions stop when the response is sent, so finish sending first there.
    if (process.env.VERCEL) await sending;

    return { queued: recipients.length };
  }
}
