import { and, asc, eq, inArray, isNotNull } from 'drizzle-orm';
import { db, schema, id, now, setSetting, setting } from '../db/index.js';
import { createCode, randomToken } from './auth.js';
import { emailTemplate, mailerStatus, queueReminderEmails, sendMail } from './mail.js';
import { publicUrl } from './documents.js';

const { webinars, webinarRegistrations, events, eventRegistrations, certificates, certificateTemplates } = schema;

/**
 * Small background jobs. No cron service, no extra package: the server runs
 * this on start and every few minutes. Every step is idempotent, so a repeated
 * run never sends a second copy or changes a finished row.
 */

const AUTO_STATUSES = ['registration_open', 'upcoming', 'live'];

function parseUtc(value) {
  if (!value) return null;
  const text = String(value).trim();
  const iso = /T|Z/.test(text) ? text : `${text.slice(0, 19).replace(' ', 'T')}Z`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

function statusFor(row, now) {
  const start = parseUtc(row.startsAt);
  if (!start) return row.status;
  const minutes = Number(row.durationMin || 60);
  const end = parseUtc(row.endsAt) || new Date(start.getTime() + minutes * 60000);
  if (now >= end) return 'completed';
  if (now >= start) return 'live';
  const deadline = parseUtc(row.registrationDeadline);
  if (deadline && now >= deadline) return 'upcoming';
  return 'registration_open';
}

async function advanceTable(table, row) {
  const next = statusFor(row, new Date());
  if (next === row.status) return 0;
  await db.update(table).set({ status: next, updatedAt: new Date().toISOString() }).where(eq(table.id, row.id));
  return 1;
}

/** Move sessions to live or completed as their clock runs out. */
async function advanceStatuses() {
  let changed = 0;
  for (const row of await db.select().from(webinars).where(inArray(webinars.status, AUTO_STATUSES))) {
    changed += await advanceTable(webinars, row);
  }
  for (const row of await db.select().from(events).where(inArray(events.status, AUTO_STATUSES))) {
    changed += await advanceTable(events, row);
  }
  return changed;
}

async function defaultTemplate() {
  return (await db.select().from(certificateTemplates).where(eq(certificateTemplates.isDefault, true)))[0]
    || (await db.select().from(certificateTemplates))[0];
}

async function issueOne({ title, recipientName, recipientEmail, memberId, webinarId, eventId }) {
  const template = await defaultTemplate();
  const certNo = await createCode('RISY-CERT-', certificates, certificates.certNo);
  const record = {
    id: id(),
    certNo,
    token: randomToken(12),
    type: 'participation',
    title,
    recipientName,
    recipientEmail,
    memberId: memberId || null,
    webinarId: webinarId || null,
    eventId: eventId || null,
    templateId: template?.id || null,
    issuedOn: new Date().toISOString().slice(0, 10),
    signatory: template?.signatory || 'RisyLab',
    signatoryTitle: template?.signatoryTitle || 'Authorised signatory',
  };
  await db.insert(certificates).values(record);
  if (recipientEmail) {
    await sendMail({
      to: recipientEmail,
      subject: `Certificate ${certNo} from RisyLab`,
      category: 'certificate',
      body: emailTemplate('Your certificate is ready', [
        `Hello ${recipientName},`,
        title,
        `Certificate ID: ${certNo}`,
        'You can check it at any time with this ID.',
        `<a href="${publicUrl(`/api/certificates/${record.token}/pdf`)}">Download the PDF</a>`,
      ], { url: publicUrl(`/verify/certificate/${certNo}`), label: 'Verify certificate' }),
    });
  }
  return 1;
}

/** A certificate for everyone checked in at this event who does not have one yet. */
export async function issueEventCertificates(event) {
  let issued = 0;
  const rows = await db.select().from(eventRegistrations)
    .where(and(eq(eventRegistrations.eventId, event.id), isNotNull(eventRegistrations.checkedInAt)));
  for (const row of rows) {
    const already = (await db.select().from(certificates)
      .where(and(eq(certificates.eventId, event.id), eq(certificates.recipientEmail, row.email))))[0];
    if (already) continue;
    issued += await issueOne({
      title: `Participation in ${event.title}`,
      recipientName: row.name,
      recipientEmail: row.email,
      memberId: row.memberId,
      eventId: event.id,
    });
  }
  return issued;
}

/** Give a participation certificate to everyone who attended a finished session. */
async function issueCertificates() {
  let issued = 0;

  const finishedWebinars = await db.select().from(webinars)
    .where(and(eq(webinars.status, 'completed'), eq(webinars.certificateEnabled, true)));
  for (const webinar of finishedWebinars) {
    const rows = await db.select().from(webinarRegistrations)
      .where(and(eq(webinarRegistrations.webinarId, webinar.id), isNotNull(webinarRegistrations.attendedAt)));
    for (const row of rows) {
      // The brackets matter: without them [0] is read from the query, not its result.
      const already = (await db.select().from(certificates)
        .where(and(eq(certificates.webinarId, webinar.id), eq(certificates.recipientEmail, row.email))))[0];
      if (already) continue;
      issued += await issueOne({
        title: `Participation in ${webinar.title}`,
        recipientName: row.name,
        recipientEmail: row.email,
        memberId: row.memberId,
        webinarId: webinar.id,
      });
    }
  }

  const finishedEvents = (await db.select().from(events)
    .where(and(eq(events.status, 'completed'), eq(events.certificateEnabled, true))));
  for (const event of finishedEvents) issued += await issueEventCertificates(event);

  return issued;
}

const REPEAT_CLEANUP = 'cleanup_repeat_certificates';

/**
 * Runs once. A lookup bug used to issue the same certificate on every run:
 * keep each person's first one per session and revoke the automatic copies.
 */
async function revokeRepeatCertificates() {
  if (await setting(REPEAT_CLEANUP)) return 0;
  const rows = await db.select().from(certificates)
    .where(eq(certificates.status, 'valid'))
    .orderBy(asc(certificates.createdAt), asc(certificates.id));
  const kept = new Set();
  const repeats = [];
  for (const row of rows) {
    const session = row.webinarId || row.eventId;
    if (!session || !row.recipientEmail || row.type !== 'participation') continue;
    const key = `${session}|${row.recipientEmail}`;
    if (!kept.has(key)) kept.add(key);
    // One made by hand in the admin panel has a creator; leave those alone.
    else if (!row.createdBy) repeats.push(row.id);
  }
  for (let start = 0; start < repeats.length; start += 500) {
    await db.update(certificates)
      .set({ status: 'revoked', revokedAt: now(), revokeReason: 'Issued twice by mistake; the first certificate stays valid.' })
      .where(inArray(certificates.id, repeats.slice(start, start + 500)));
  }
  await setSetting(REPEAT_CLEANUP, repeats.length);
  console.log(`[automation] revoked ${repeats.length} repeat certificate(s)`);
  return repeats.length;
}

let lastRun = null;
let running = false;

/** Run every job once. Safe to call often. */
export async function runAutomation({ reminders = true } = {}) {
  if (running) return lastRun;
  running = true;
  const startedAt = new Date().toISOString();
  const summary = { at: startedAt, statuses: 0, reminders: 0, certificates: 0, mail: mailerStatus().provider };
  try {
    const revoked = await revokeRepeatCertificates();
    if (revoked) summary.revokedRepeats = revoked;
    summary.statuses = await advanceStatuses();
    if (reminders && mailerStatus().configured) summary.reminders = await queueReminderEmails(26);
    summary.certificates = await issueCertificates();
    lastRun = summary;
    if (summary.statuses || summary.reminders || summary.certificates) {
      console.log(`[automation] statuses ${summary.statuses}, reminders ${summary.reminders}, certificates ${summary.certificates}`);
    }
  } catch (error) {
    console.error('[automation]', error);
    lastRun = { ...summary, error: error.message };
  } finally {
    running = false;
  }
  return lastRun;
}

export const automationStatus = () => lastRun;

/** Start the background loop. The timer never keeps the process alive on its own. */
export function startAutomation(intervalMinutes = 10) {
  runAutomation();
  const timer = setInterval(() => { runAutomation(); }, intervalMinutes * 60000);
  timer.unref?.();
  return timer;
}

