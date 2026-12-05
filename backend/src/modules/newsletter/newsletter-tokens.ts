import { createHmac, timingSafeEqual } from 'crypto';

export type TokenPurpose = 'confirm' | 'unsubscribe';

function secret() {
  const value = process.env.NEWSLETTER_SECRET || process.env.JWT_SECRET;
  if (!value) throw new Error('NEWSLETTER_SECRET or JWT_SECRET must be set');
  return value;
}

function signature(purpose: TokenPurpose, subscriberId: string) {
  return createHmac('sha256', secret()).update(`newsletter:${purpose}:${subscriberId}`).digest('base64url');
}

/** A link token that proves the holder received an email for this subscriber. Nothing is stored. */
export function signNewsletterToken(purpose: TokenPurpose, subscriberId: string) {
  return `${subscriberId}.${signature(purpose, subscriberId)}`;
}

/** Returns the subscriber id when the token is genuine for this purpose, otherwise null. */
export function verifyNewsletterToken(purpose: TokenPurpose, token: unknown): string | null {
  if (typeof token !== 'string' || token.length > 200) return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const id = token.slice(0, dot);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) return null;
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(signature(purpose, id));
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}
