import { Resend } from 'resend';
import nodemailer from 'nodemailer';

export const TARGET_EMAIL = 'collabs.yash@gmail.com';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatEntries(payload) {
  return Object.entries(payload).filter(
    ([key, val]) => !key.startsWith('_') && key !== 'website' && String(val ?? '').trim() !== ''
  );
}

function buildEmailBodies(subject, entries) {
  const text = entries.map(([k, v]) => `${k}: ${v}`).join('\n');
  const rowsHtml = entries
    .map(
      ([k, v]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e5e5e7;font-weight:600;color:#55555c;text-transform:uppercase;font-size:11px;letter-spacing:0.06em;width:150px;">${escapeHtml(k)}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e5e5e7;color:#0b0b0c;font-size:14px;">${escapeHtml(v)}</td>
        </tr>`
    )
    .join('');

  const html = `
    <div style="font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f7f7f8;padding:32px 16px;">
      <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e5e5e7;border-top:4px solid #FF5200;border-radius:12px;overflow:hidden;">
        <div style="padding:24px 24px 16px;">
          <div style="display:inline-block;background:#0b0b0c;color:#FF5200;font-weight:800;font-size:12px;letter-spacing:0.1em;padding:6px 12px;border-radius:6px;border:1px solid #FF5200;">WOLF ENTERTAINMENT</div>
          <h1 style="margin:14px 0 4px;font-size:20px;color:#0b0b0c;">${escapeHtml(subject)}</h1>
          <p style="margin:0;color:#55555c;font-size:13px;">Wolf Entertainment — Talent Management &amp; Media Agency</p>
        </div>
        <table style="width:100%;border-collapse:collapse;border-top:1px solid #e5e5e7;">
          ${rowsHtml}
        </table>
      </div>
    </div>
  `;

  return { text, html };
}

/**
 * Dispatches an enquiry notification to collabs.yash@gmail.com via Resend (primary)
 * or Gmail SMTP (local fallback). Honors the hidden `website` honeypot field.
 */
export async function dispatchEnquiryEmail(payload, env = process.env) {
  if (payload && String(payload.website || '').trim() !== '') {
    return { ok: true, emailed: true, spamFiltered: true };
  }

  const entries = formatEntries(payload || {});
  if (entries.length === 0 || !payload?.email) {
    const err = new Error('Missing required enquiry fields.');
    err.statusCode = 400;
    throw err;
  }

  const subject = String(payload._subject || 'Wolf Entertainment — New Enquiry');
  const { text, html } = buildEmailBodies(subject, entries);
  const replyTo = String(payload.email).trim();

  if (env.RESEND_API_KEY) {
    const resend = new Resend(env.RESEND_API_KEY);
    const fromEmail = env.RESEND_FROM_EMAIL || 'Wolf Entertainment <onboarding@resend.dev>';
    const toEmail = env.ENQUIRY_TO_EMAIL || TARGET_EMAIL;

    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [toEmail],
      replyTo,
      subject,
      html,
      text,
    });

    if (error) {
      const err = new Error(error.message || 'Resend API failed');
      err.statusCode = 502;
      throw err;
    }

    // Send branded auto-confirmation only when using a verified custom sender domain
    const isCustomDomain = !fromEmail.toLowerCase().includes('resend.dev');
    if (isCustomDomain && replyTo) {
      await resend.emails
        .send({
          from: fromEmail,
          to: [replyTo],
          replyTo: toEmail,
          subject: 'Received — Wolf Entertainment',
          text: 'Thanks for reaching out to Wolf Entertainment. Yash Dhingra’s desk has received your enquiry and will respond within 24 hours.',
          html: `
            <div style="font-family:Inter,-apple-system,sans-serif;max-width:540px;margin:0 auto;padding:24px;border:1px solid #e5e5e7;border-top:4px solid #FF5200;border-radius:12px;">
              <p style="font-weight:800;color:#FF5200;margin:0 0 8px;">WOLF ENTERTAINMENT</p>
              <h2 style="margin:0 0 12px;color:#0b0b0c;">We received your submission.</h2>
              <p style="color:#55555c;line-height:1.6;">Thanks for connecting with us. Yash Dhingra’s desk reviews every creator profile and brand brief within 24 hours.</p>
            </div>
          `,
        })
        .catch(() => {});
    }

    return { ok: true, emailed: true, provider: 'resend', id: data?.id || null };
  }

  if (env.GMAIL_APP_PASSWORD) {
    const gmailUser = env.GMAIL_USER || TARGET_EMAIL;
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: gmailUser, pass: env.GMAIL_APP_PASSWORD },
    });

    await transporter.sendMail({
      from: `"Wolf Entertainment" <${gmailUser}>`,
      to: TARGET_EMAIL,
      replyTo,
      subject,
      text,
      html,
    });

    return { ok: true, emailed: true, provider: 'gmail' };
  }

  return { ok: true, emailed: false, provider: null };
}
