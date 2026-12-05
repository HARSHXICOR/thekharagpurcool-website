import { signNewsletterToken, verifyNewsletterToken } from './newsletter-tokens';
import { confirmEmail, newPostEmail } from './newsletter-emails';

const ID = '3f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f';

describe('newsletter tokens', () => {
  beforeAll(() => {
    process.env.NEWSLETTER_SECRET = 'test-secret';
  });

  it('round-trips for the same purpose', () => {
    expect(verifyNewsletterToken('confirm', signNewsletterToken('confirm', ID))).toBe(ID);
    expect(verifyNewsletterToken('unsubscribe', signNewsletterToken('unsubscribe', ID))).toBe(ID);
  });

  it('rejects a token made for another purpose', () => {
    expect(verifyNewsletterToken('unsubscribe', signNewsletterToken('confirm', ID))).toBeNull();
  });

  it('rejects tampered or malformed tokens', () => {
    const other = '00000000-0000-4000-8000-000000000000';
    const sig = signNewsletterToken('confirm', ID).split('.')[1];
    expect(verifyNewsletterToken('confirm', `${other}.${sig}`)).toBeNull();
    expect(verifyNewsletterToken('confirm', `${ID}.x`)).toBeNull();
    expect(verifyNewsletterToken('confirm', 'nonsense')).toBeNull();
    expect(verifyNewsletterToken('confirm', 42)).toBeNull();
  });
});

describe('newsletter emails', () => {
  it('escapes post text in HTML', () => {
    const email = newPostEmail(
      { title: '<script>x</script> & "Reels"', excerpt: null, url: 'https://e.com/blog/a', imageUrl: null },
      'https://e.com/u',
    );
    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;');
    expect(email.text).toContain('https://e.com/u');
  });

  it('puts the confirm link in both versions', () => {
    const email = confirmEmail('https://e.com/newsletter/confirm?token=abc');
    expect(email.html).toContain('https://e.com/newsletter/confirm?token=abc');
    expect(email.text).toContain('https://e.com/newsletter/confirm?token=abc');
  });
});
