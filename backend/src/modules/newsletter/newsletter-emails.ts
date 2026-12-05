/** Email bodies for the blog newsletter. Every value is HTML-escaped. */

export type EmailContent = { subject: string; html: string; text: string };

const esc = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function layout(inner: string, footer: string) {
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#f4f4f7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2937">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f7;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:linear-gradient(135deg,#4f5bd5,#d62976,#feda75);background-color:#d62976;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:700">The Kharagpur Wala</td></tr>
<tr><td style="padding:28px;font-size:16px;line-height:1.6">${inner}</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #eee;font-size:12px;line-height:1.5;color:#6b7280">${footer}</td></tr>
</table></td></tr></table></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:28px 0"><a href="${esc(href)}" style="display:inline-block;background:#7c3aed;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:999px;font-weight:600">${esc(label)}</a></p>`;

export function confirmEmail(confirmUrl: string): EmailContent {
  return {
    subject: 'Confirm your subscription to The Kharagpur Wala blog',
    html: layout(
      `<h1 style="font-size:22px;margin:0 0 12px">One click to confirm</h1>
<p>Thanks for signing up for marketing tips from The Kharagpur Wala. Please confirm it was you:</p>
${button(confirmUrl, 'Confirm my email')}
<p style="font-size:14px;color:#6b7280">If you did not sign up, ignore this email and you will not hear from us again.</p>`,
      'You received this because someone entered this address on thekharagpurwala.com.',
    ),
    text: `Thanks for signing up for marketing tips from The Kharagpur Wala.\n\nConfirm your email: ${confirmUrl}\n\nIf you did not sign up, ignore this email and you will not hear from us again.`,
  };
}

export function welcomeEmail(blogUrl: string, unsubscribeUrl: string): EmailContent {
  return {
    subject: "You're subscribed to The Kharagpur Wala blog",
    html: layout(
      `<h1 style="font-size:22px;margin:0 0 12px">You're in!</h1>
<p>We will email you when we publish a new article: practical tips on Instagram reels and local marketing for businesses in Kharagpur and Paschim Midnapore.</p>
${button(blogUrl, 'Read the blog')}`,
      `Don't want these emails? <a href="${esc(unsubscribeUrl)}" style="color:#6b7280">Unsubscribe</a>.`,
    ),
    text: `You're subscribed! We will email you when we publish a new article.\n\nRead the blog: ${blogUrl}\n\nUnsubscribe: ${unsubscribeUrl}`,
  };
}

export function newPostEmail(
  post: { title: string; excerpt: string | null; url: string; imageUrl: string | null },
  unsubscribeUrl: string,
): EmailContent {
  const image = post.imageUrl
    ? `<p style="margin:0 0 20px"><img src="${esc(post.imageUrl)}" alt="" width="504" style="width:100%;max-width:504px;border-radius:12px;display:block"></p>`
    : '';
  return {
    subject: post.title,
    html: layout(
      `${image}<p style="margin:0 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#d62976;font-weight:700">New on the blog</p>
<h1 style="font-size:22px;margin:0 0 12px">${esc(post.title)}</h1>
${post.excerpt ? `<p>${esc(post.excerpt)}</p>` : ''}
${button(post.url, 'Read the article')}`,
      `You get these because you subscribed on thekharagpurwala.com. <a href="${esc(unsubscribeUrl)}" style="color:#6b7280">Unsubscribe</a>.`,
    ),
    text: `New on the blog: ${post.title}\n\n${post.excerpt ? post.excerpt + '\n\n' : ''}Read it: ${post.url}\n\nUnsubscribe: ${unsubscribeUrl}`,
  };
}
