import { and, count, eq, gte, like, lte, sql } from 'drizzle-orm';
import { db, pool, schema, id } from '../db/index.js';

const { emailOutbox } = schema;

/**
 * Email provider interface.
 * If SMTP or Resend settings are present the message is sent.
 * Otherwise it stays in email_outbox with status "skipped" so the admin sees
 * that no mail was delivered. Nothing here reports a false success.
 */

export function mailerStatus() {
  const brevo = !!process.env.BREVO_API_KEY;
  const smtp = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  const resend = !!process.env.RESEND_API_KEY;
  return {
    configured: brevo || resend || smtp,
    provider: brevo ? 'brevo' : resend ? 'resend' : smtp ? 'smtp' : 'none',
    from: process.env.MAIL_FROM || process.env.BREVO_SENDER_EMAIL || process.env.SMTP_USER || '',
  };
}

/** "RisyLab <no-reply@risylab.org>" -> { name, email } */
function parseAddress(value) {
  const text = String(value || '').trim();
  const match = text.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (match) return { name: match[1].replace(/^"|"$/g, '') || 'RisyLab', email: match[2].trim() };
  return { name: process.env.BREVO_SENDER_NAME || 'RisyLab', email: text };
}

async function deliverOutboxRow(row) {
  const status = mailerStatus();

  if (!status.configured) {
    await db.update(emailOutbox)
      .set({
        status: 'skipped',
        attempts: (row.attempts || 0) + 1,
        error: 'No email provider configured. Set BREVO_API_KEY and MAIL_FROM, or RESEND_API_KEY, or SMTP_HOST, SMTP_USER, SMTP_PASS.',
      })
      .where(eq(emailOutbox.id, row.id));
    return { sent: false, reason: 'no_provider' };
  }

  try {
    if (status.provider === 'brevo') {
      const sender = parseAddress(status.from);
      if (!sender.email) throw new Error('Set MAIL_FROM to a sender address verified in Brevo.');
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': process.env.BREVO_API_KEY,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({ sender, to: [{ email: row.toEmail }], subject: row.subject, htmlContent: row.body }),
      });
      if (!response.ok) throw new Error(`Brevo responded ${response.status}: ${await response.text()}`);
    } else if (status.provider === 'resend') {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: status.from, to: [row.toEmail], subject: row.subject, html: row.body }),
      });
      if (!response.ok) throw new Error(`Resend responded ${response.status}: ${await response.text()}`);
    } else {
      const { default: nodemailer } = await import('nodemailer');
      const port = Number(process.env.SMTP_PORT || 465);
      const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transport.sendMail({ from: status.from, to: row.toEmail, subject: row.subject, html: row.body });
    }
    await db.update(emailOutbox)
      .set({ status: 'sent', sentAt: sql`now()::text`, attempts: (row.attempts || 0) + 1, error: '' })
      .where(eq(emailOutbox.id, row.id));
    return { id: row.id, sent: true };
  } catch (error) {
    await db.update(emailOutbox)
      .set({ status: 'failed', error: String(error.message).slice(0, 500), attempts: (row.attempts || 0) + 1 })
      .where(eq(emailOutbox.id, row.id));
    console.error('[mail] send failed', error.message);
    return { id: row.id, sent: false, reason: error.message };
  }
}

export async function sendMail({ to, subject, body, category = 'transactional' }) {
  const mailId = id();
  await db.insert(emailOutbox)
    .values({ id: mailId, toEmail: to, subject, body, category, status: 'queued' });
  const row = { id: mailId, toEmail: to, subject, body, attempts: 0 };
  const result = await deliverOutboxRow(row);
  return { id: mailId, sent: result.sent, reason: result.reason };
}

export async function retryFailedEmails() {
  const rows = await db.select().from(emailOutbox).where(eq(emailOutbox.status, 'failed'));
  let sent = 0;
  let failed = 0;
  let skipped = 0;
  for (const row of rows) {
    const result = await deliverOutboxRow(row);
    if (result.sent) sent += 1;
    else if (result.reason === 'no_provider') skipped += 1;
    else failed += 1;
  }
  return { total: rows.length, sent, failed, skipped };
}

/** For text a visitor typed: stops it becoming markup or a link in an email. */
export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function emailTemplate(title, lines, action) {
  const body = lines.map((line) => `<p style="margin:0 0 12px;line-height:1.6">${line}</p>`).join('');
  const button = action
    ? `<p style="margin:24px 0"><a href="${action.url}" style="background:#e6007e;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600">${action.label}</a></p>`
    : '';
  return `<!doctype html><html><body style="margin:0;background:#f6f7f9;padding:24px;font-family:Inter,Arial,sans-serif;color:#1f2937">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;padding:28px;border:1px solid #e5e7eb">
    <p style="color:#e6007e;font-weight:700;letter-spacing:.08em;font-size:12px;text-transform:uppercase;margin:0 0 8px">RisyLab</p>
    <h1 style="font-size:22px;margin:0 0 18px">${title}</h1>
    ${body}${button}
    <hr style="border:none;border-top:1px solid #eef0f3;margin:24px 0" />
    <p style="font-size:12px;color:#6b7280;margin:0">RisyLab — Research &amp; Innovation Society for Youth.</p>
  </div></body></html>`;
}

/** Queue a reminder once per registration, for webinars that start in the next N hours. */
export async function queueReminderEmails(hoursAhead = 26) {
  const result = await pool.query(`
    SELECT r.email, r.name, w.title, w.starts_at, w.meeting_url, w.timezone
      FROM webinar_registrations r
      JOIN webinars w ON w.id = r.webinar_id
     WHERE r.status = 'registered'
       AND r.payment_status IN ('free','paid')
       AND w.status IN ('registration_open','upcoming')
       AND w.starts_at::timestamp BETWEEN now() AND now() + interval '${Number(hoursAhead)} hours'
       AND NOT EXISTS (
         SELECT 1 FROM email_outbox e
          WHERE e.to_email = r.email AND e.category = 'webinar_reminder'
            AND e.subject LIKE '%' || w.title || '%'
       )
  `);
  const rows = result.rows;
  for (const row of rows) {
    sendMail({
      to: row.email,
      subject: `Reminder: ${row.title} starts soon`,
      category: 'webinar_reminder',
      body: emailTemplate(`Reminder: ${row.title}`, [
        `Hello ${row.name || 'there'},`,
        `This is a reminder that the webinar starts at ${row.starts_at} UTC (${row.timezone}).`,
        row.meeting_url
          ? `Join link: <a href="${row.meeting_url}">${row.meeting_url}</a>`
          : 'The join link will be shared by the organizer.',
      ]),
    });
  }
  return rows.length;
}

export async function outboxStats() {
  const total = (await db.select({ n: count() }).from(emailOutbox))[0].n;
  const byStatus = await db
    .select({ status: emailOutbox.status, n: count() })
    .from(emailOutbox)
    .groupBy(emailOutbox.status)
    ;
  const map = Object.fromEntries(byStatus.map((row) => [row.status, row.n]));
  return {
    total,
    sent: map.sent || 0,
    queued: map.queued || 0,
    failed: map.failed || 0,
    skipped: map.skipped || 0,
    provider: mailerStatus(),
  };
}
