import * as crypto from 'crypto';

export type SignedRequestPayload = {
  user_id: string;
  algorithm?: string;
  issued_at?: number;
  [key: string]: unknown;
};

/**
 * Verifies and decodes a Meta `signed_request` (sent to data deletion and deauthorize callbacks):
 * `<base64url HMAC-SHA256 signature>.<base64url JSON payload>`, signed with the app secret.
 * Returns the payload, or null when the signature does not match any of the given secrets.
 */
export function parseSignedRequest(
  signedRequest: unknown,
  secrets: (string | undefined)[],
): SignedRequestPayload | null {
  if (typeof signedRequest !== 'string' || signedRequest.length > 8192) return null;
  const parts = signedRequest.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [encodedSignature, encodedPayload] = parts;

  const signature = Buffer.from(encodedSignature, 'base64url');
  const matches = secrets.some((secret) => {
    if (!secret) return false;
    const expected = crypto.createHmac('sha256', secret).update(encodedPayload).digest();
    return expected.length === signature.length && crypto.timingSafeEqual(expected, signature);
  });
  if (!matches) return null;

  let payload: SignedRequestPayload;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (payload?.algorithm && String(payload.algorithm).toUpperCase() !== 'HMAC-SHA256') return null;
  if (typeof payload?.user_id !== 'string' && typeof payload?.user_id !== 'number') return null;
  return { ...payload, user_id: String(payload.user_id) };
}

/** Short code a person can quote to check on their deletion request. */
export function newConfirmationCode() {
  return crypto.randomBytes(9).toString('base64url').toUpperCase().replace(/[^A-Z0-9]/g, 'X');
}
