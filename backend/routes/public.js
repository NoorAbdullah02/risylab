import { Router } from 'express';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { and, asc, count, desc, eq, inArray, like, or, sql } from 'drizzle-orm';
import { db, schema, STORAGE_DIR, setting, json } from '../db/index.js';
import { rateLimit, randomToken, createCode, audit } from '../lib/auth.js';
import { publicUrl, qrDataUrl } from '../lib/documents.js';
import * as bkash from '../lib/bkash.js';
import { paymentAccounts } from '../lib/formPayment.js';
import { answerProblem } from '../lib/formRules.js';
import { certificateFile } from '../lib/certificateFile.js';
import { sendMail, emailTemplate, mailerStatus, escapeHtml } from '../lib/mail.js';
import {
  wrap, text, email, int, notFound, bad, conflict, pagination, paged, jsonFields, notify, notificationsForStaff,
} from '../lib/util.js';

const router = Router();
const {
  members, departments, teams, teamMembers, projects, projectMembers, publications, agents, agentVersions,
  webinars, webinarSeries, webinarSpeakers, speakers, webinarRegistrations, events, eventRegistrations,
  posts, resources, galleryItems, newsletterSubscribers, contactMessages, forms, formFields, formSubmissions,
  pageViews, certificates,
} = schema;

const isPast = (value) => !!value && new Date(`${String(value).slice(0, 19).replace(' ', 'T')}Z`) < new Date();
const toList = (value) => String(value || '').split(',').map((item) => item.trim()).filter(Boolean);

export function publicMember(row, department) {
  if (!row) return null;
  return {
    id: row.id,
    memberNo: row.memberNo,
    name: row.fullName,
    photo: row.photoUrl,
    position: row.position,
    department: department?.name || '',
    departmentSlug: department?.slug || '',
    institution: row.institution,
    bio: row.bio,
    skills: toList(row.skills),
    interests: toList(row.researchInterests),
    email: row.emailPublic ? row.publicEmail : '',
    social: { github: row.githubUrl, linkedin: row.linkedinUrl, scholar: row.scholarUrl, website: row.websiteUrl },
    joinedOn: row.joinedOn,
    category: row.category,
    status: row.status,
    expiresOn: row.expiresOn,
  };
}

const publicPost = (row) => ({
  id: row.id,
  code: row.code,
  slug: row.slug,
  type: row.type,
  title: row.title,
  excerpt: row.excerpt,
  body: row.body,
  cover: row.coverUrl,
  author: row.author,
  category: row.category,
  tags: toList(row.tags),
  publishedAt: row.publishAt || row.createdAt,
  seoTitle: row.seoTitle,
  seoDescription: row.seoDescription,
  featured: !!row.featured,
});

const publicAgent = (row) => ({
  id: row.id,
  code: row.code,
  slug: row.slug,
  name: row.name,
  tagline: row.tagline,
  description: row.description,
  category: row.category,
  capabilities: toList(row.capabilities),
  version: row.version,
  status: row.status,
  integrationStatus: row.integrationStatus,
  docs: row.docs,
  docsUrl: row.docsUrl,
  accessUrl: row.accessUrl,
  maintainer: row.maintainer,
  developer: row.developer,
  logo: row.logoUrl,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const publicProject = (row, extra = {}) => ({
  id: row.id,
  code: row.code,
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  description: row.description,
  domain: row.domain,
  status: row.status,
  startOn: row.startOn,
  endOn: row.endOn,
  technologies: toList(row.technologies),
  githubUrl: row.githubUrl,
  demoUrl: row.demoUrl,
  image: row.imageUrl,
  gallery: json(row.gallery, []),
  lead: extra.lead || '',
  members: extra.members || [],
});

const publicPublication = (row) => ({
  id: row.id,
  code: row.code,
  slug: row.slug,
  title: row.title,
  authors: row.authors,
  abstract: row.abstract,
  venue: row.venue,
  doi: row.doi,
  publishedOn: row.publishedOn,
  domain: row.domain,
  pdfUrl: row.pdfUrl,
  externalUrl: row.externalUrl,
  citation: row.citation,
  image: row.imageUrl,
  featured: !!row.featured,
});

const publicEvent = (row, count = 0) => ({
  id: row.id,
  code: row.code,
  slug: row.slug,
  title: row.title,
  description: row.description,
  category: row.category,
  startsAt: row.startsAt,
  endsAt: row.endsAt,
  location: row.location,
  mode: row.mode,
  poster: row.posterUrl,
  capacity: row.capacity,
  registrationDeadline: row.registrationDeadline,
  meetingUrl: row.meetingUrl,
  status: row.status,
  gallery: json(row.gallery, []),
  registrationCount: count,
});

const publicWebinar = (row, extra = {}) => ({
  id: row.id,
  code: row.code,
  slug: row.slug,
  title: row.title,
  description: row.description,
  topic: row.topic,
  category: row.category,
  startsAt: row.startsAt,
  endsAt: row.endsAt,
  timezone: row.timezone,
  durationMin: row.durationMin,
  registrationDeadline: row.registrationDeadline,
  // A paid session's join link goes only to people whose payment is confirmed, by email.
  meetingUrl: Number(row.fee || 0) > 0 ? '' : row.meetingUrl,
  registrationUrl: row.registrationUrl,
  poster: row.posterUrl,
  capacity: row.capacity,
  status: row.status,
  fee: Number(row.fee || 0),
  recordingUrl: row.recordingUrl,
  registrationCount: extra.registrationCount ?? 0,
  series: extra.series || '',
  speakers: extra.speakers || [],
});

async function settingsPublic() {
  const keys = [
    'site_name', 'site_tagline', 'tagline', 'site_description', 'contact_email', 'contact_phone', 'whatsapp', 'address',
    'facebook', 'instagram', 'youtube', 'linkedin', 'facebook_url', 'instagram_url', 'youtube_url', 'linkedin_url',
    'about_text', 'mission_text', 'vision_text', 'founded_year',
    'seo_default_title', 'seo_default_description', 'join_photo_url', 'join_photo_credit',
    'payment_bkash', 'payment_nagad', 'payment_note',
  ];
  const out = {};
  for (const key of keys) out[key] = await setting(key);
  // Admin settings save a few keys under different names. Copy them across so
  // every admin edit reaches the public site.
  if (!out.site_tagline) out.site_tagline = out.tagline || '';
  // The admin form writes the *_url keys, so they win over older plain keys.
  if (out.facebook_url) out.facebook = out.facebook_url;
  if (out.instagram_url) out.instagram = out.instagram_url;
  if (out.youtube_url) out.youtube = out.youtube_url;
  if (out.linkedin_url) out.linkedin = out.linkedin_url;
  return out;
}

async function logView(req, path) {
  try {
    await db.insert(pageViews).values({
      id: crypto.randomUUID(),
      path: String(path).slice(0, 200),
      referrer: String(req.get('referer') || '').slice(0, 200),
      sessionId: String(req.cookies?.risy_vid || req.ip || '').slice(0, 80),
    });
    const total = (await db.select({ n: count() }).from(pageViews))[0].n;
    if (total > 200000) await db.delete(pageViews).where(sql`created_at < (now() - interval '90 days')::text`);
  } catch {
    /* analytics must never break a page */
  }
}

export function nextOccurrences(series, total = 4) {
  const [hour, minute] = String(series.startTime || '20:00').split(':').map(Number);
  const out = [];
  const cursor = new Date();
  // The series time is wall-clock Asia/Dhaka; store UTC by removing 6 hours.
  cursor.setUTCHours(hour - 6, minute, 0, 0);
  for (let i = 0; i < total; i += 1) {
    let delta = (series.weekday - cursor.getUTCDay() + 7) % 7;
    if (delta === 0 && cursor <= new Date()) delta = 7;
    cursor.setUTCDate(cursor.getUTCDate() + delta);
    out.push(cursor.toISOString().slice(0, 19).replace('T', ' '));
    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }
  return out;
}

/* ------------------------------- config ------------------------------- */

const REGISTRATION_KEYS = ['name', 'email', 'phone', 'organization'];

/** Which fields the webinar and event forms show. Name and email are always asked. */
async function registrationFields() {
  const raw = json(await setting('registration_fields'), null);
  const chosen = Array.isArray(raw) ? raw.filter((key) => REGISTRATION_KEYS.includes(key)) : [];
  if (!chosen.length) return REGISTRATION_KEYS;
  return [...new Set(['name', 'email', ...chosen])];
}

router.get('/config', async (_req, res) => {
  const status = mailerStatus();
  res.json({
    site: await settingsPublic(),
    email: { configured: status.configured, provider: status.provider },
    registrationFields: await registrationFields(),
    bkash: { enabled: bkash.bkashEnabled(), callbackPath: '/bkash/callback' },
    version: '1.0.0',
  });
});

router.post('/track', rateLimit({ windowMs: 60_000, max: 120 }), (req, res) => {
  const path = text(req.body.path, { max: 200, field: 'Path', required: true });
  logView(req, path);
  res.json({ ok: true });
});

/* ------------------------------- members ------------------------------ */

router.get('/members', wrap(async (req, res) => {
  const { page, limit, offset } = pagination(req, { defaultLimit: 60, maxLimit: 200 });
  const where = [eq(members.hidden, false), inArray(members.status, ['active', 'alumni'])];
  if (req.query.category) where.push(eq(members.category, String(req.query.category)));
  if (req.query.department) where.push(eq(departments.slug, String(req.query.department)));
  if (req.query.q) {
    const term = `%${req.query.q}%`;
    where.push(or(like(members.fullName, term), like(members.position, term), like(members.skills, term)));
  }
  const rows = await db
    .select({ m: members, d: departments })
    .from(members)
    .leftJoin(departments, eq(departments.id, members.departmentId))
    .where(and(...where))
    .orderBy(asc(members.sortOrder), asc(members.fullName))
    .limit(limit)
    .offset(offset)
    ;
  const total = (await db
    .select({ n: count() })
    .from(members)
    .leftJoin(departments, eq(departments.id, members.departmentId))
    .where(and(...where)))[0].n;
  paged(res, rows.map((row) => publicMember(row.m, row.d)), total, page, limit);
}));

router.get('/members/:key', wrap(async (req, res) => {
  const rows = await db
    .select({ m: members, d: departments })
    .from(members)
    .leftJoin(departments, eq(departments.id, members.departmentId))
    .where(and(eq(members.hidden, false), or(eq(members.id, req.params.key), eq(members.memberNo, req.params.key))));
  const row = rows[0];
  if (!row) throw notFound('Member not found.');
  const memberProjects = (await db
    .select({ slug: projects.slug, title: projects.title })
    .from(projectMembers)
    .innerJoin(projects, eq(projects.id, projectMembers.projectId))
    .where(and(eq(projectMembers.memberId, row.m.id), eq(projects.publish, true))))
    ;
  const memberTeams = await db
    .select({ name: teams.name, slug: teams.slug, role: teamMembers.role })
    .from(teamMembers)
    .innerJoin(teams, eq(teams.id, teamMembers.teamId))
    .where(eq(teamMembers.memberId, row.m.id))
    ;
  res.json({ data: { ...publicMember(row.m, row.d), projects: memberProjects, teams: memberTeams } });
}));

router.get('/teams', wrap(async (_req, res) => {
  const rows = await db.select().from(teams).orderBy(asc(teams.sortOrder), asc(teams.name));
  const data = await Promise.all(rows.map(async (team) => ({
    id: team.id,
    slug: team.slug,
    name: team.name,
    kind: team.kind,
    description: team.description,
    members: (await db
      .select({ m: members, d: departments, role: teamMembers.role })
      .from(teamMembers)
      .innerJoin(members, eq(members.id, teamMembers.memberId))
      .leftJoin(departments, eq(departments.id, members.departmentId))
      .where(and(eq(teamMembers.teamId, team.id), eq(members.hidden, false), inArray(members.status, ['active', 'alumni'])))
      .orderBy(asc(members.sortOrder)))
      .map((row) => ({ ...publicMember(row.m, row.d), teamRole: row.role })),
  })));
  res.json({ data });
}));

router.get('/departments', wrap(async (_req, res) => {
  res.json({ data: await db.select({ id: departments.id, slug: departments.slug, name: departments.name, description: departments.description }).from(departments).orderBy(asc(departments.sortOrder)) });
}));

/* ------------------------- projects & publications ------------------- */

router.get('/projects', wrap(async (req, res) => {
  const where = [eq(projects.publish, true)];
  if (req.query.status) where.push(eq(projects.status, String(req.query.status)));
  if (req.query.domain) where.push(eq(projects.domain, String(req.query.domain)));
  if (req.query.q) {
    const term = `%${req.query.q}%`;
    where.push(or(like(projects.title, term), like(projects.summary, term), like(projects.domain, term)));
  }
  const rows = await db.select().from(projects).where(and(...where)).orderBy(asc(projects.sortOrder), desc(projects.createdAt));
  const ids = rows.map((row) => row.id);
  const people = ids.length
    ? await db
        .select({ projectId: projectMembers.projectId, role: projectMembers.role, id: members.id, name: members.fullName, photo: members.photoUrl })
        .from(projectMembers)
        .innerJoin(members, eq(members.id, projectMembers.memberId))
        .where(inArray(projectMembers.projectId, ids))
        
    : [];
  res.json({
    data: rows.map((row) => publicProject(row, {
      lead: people.find((person) => person.projectId === row.id && /lead/i.test(person.role))?.name || '',
      members: people.filter((person) => person.projectId === row.id),
    })),
  });
}));

router.get('/projects/:slug', wrap(async (req, res) => {
  const row = (await db.select().from(projects).where(and(eq(projects.slug, req.params.slug), eq(projects.publish, true))))[0];
  if (!row) throw notFound('Project not found.');
  const people = (await db
    .select({ role: projectMembers.role, id: members.id, name: members.fullName, photo: members.photoUrl, position: members.position })
    .from(projectMembers)
    .innerJoin(members, eq(members.id, projectMembers.memberId))
    .where(eq(projectMembers.projectId, row.id)))
    ;
  res.json({ data: publicProject(row, { lead: people.find((person) => /lead/i.test(person.role))?.name || '', members: people }) });
}));

router.get('/publications', wrap(async (req, res) => {
  const where = [eq(publications.publish, true)];
  if (req.query.domain) where.push(eq(publications.domain, String(req.query.domain)));
  if (req.query.q) {
    const term = `%${req.query.q}%`;
    where.push(or(like(publications.title, term), like(publications.venue, term), like(publications.doi, term)));
  }
  const rows = await db.select().from(publications).where(and(...where)).orderBy(desc(publications.publishedOn), asc(publications.sortOrder));
  res.json({ data: rows.map(publicPublication) });
}));

router.get('/publications/:slug', wrap(async (req, res) => {
  const row = (await db.select().from(publications).where(and(eq(publications.slug, req.params.slug), eq(publications.publish, true))))[0];
  if (!row) throw notFound('Publication not found.');
  res.json({ data: publicPublication(row) });
}));

/* ------------------------------- agents ------------------------------- */

router.get('/agents', wrap(async (req, res) => {
  const where = [eq(agents.published, true)];
  if (req.query.category) where.push(eq(agents.category, String(req.query.category)));
  if (req.query.status) where.push(eq(agents.status, String(req.query.status)));
  if (req.query.q) {
    const term = `%${req.query.q}%`;
    where.push(or(like(agents.name, term), like(agents.tagline, term), like(agents.capabilities, term)));
  }
  const rows = await db.select().from(agents).where(and(...where)).orderBy(asc(agents.sortOrder), asc(agents.name));
  res.json({ data: rows.map(publicAgent) });
}));

router.get('/agents/:slug', wrap(async (req, res) => {
  const row = (await db.select().from(agents).where(and(eq(agents.slug, req.params.slug), eq(agents.published, true))))[0];
  if (!row) throw notFound('Agent not found.');
  const versions = (await db
    .select({ version: agentVersions.version, notes: agentVersions.notes, releasedOn: agentVersions.releasedOn })
    .from(agentVersions)
    .where(eq(agentVersions.agentId, row.id))
    .orderBy(desc(agentVersions.releasedOn))
    );
  res.json({ data: { ...publicAgent(row), versions } });
}));

/* ------------------------------ webinars ------------------------------ */

router.get('/webinars', wrap(async (req, res) => {
  const where = [eq(webinars.publish, true), sql`${webinars.status} != 'draft'`];
  if (req.query.upcoming === '1') where.push(sql`${webinars.startsAt} >= now()::text`, sql`${webinars.status} != 'cancelled'`);
  if (req.query.past === '1') where.push(sql`${webinars.startsAt} < now()::text`);
  if (req.query.status) where.push(eq(webinars.status, String(req.query.status)));
  if (req.query.category) where.push(eq(webinars.category, String(req.query.category)));
  const rows = await db
    .select({
      w: webinars,
      seriesName: webinarSeries.name,
      registrationCount: sql`(SELECT COUNT(*) FROM webinar_registrations r WHERE r.webinar_id = ${webinars.id} AND r.status IN ('registered','attended'))`,
    })
    .from(webinars)
    .leftJoin(webinarSeries, eq(webinarSeries.id, webinars.seriesId))
    .where(and(...where))
    .orderBy(asc(sql`${webinars.startsAt}`))
    .limit(200)
    ;
  const ids = rows.map((row) => row.w.id);
  const speakerRows = ids.length
    ? await db
        .select({ webinarId: webinarSpeakers.webinarId, name: speakers.name, title: speakers.title, organization: speakers.organization, photo: speakers.photoUrl, bio: speakers.bio })
        .from(webinarSpeakers)
        .innerJoin(speakers, eq(speakers.id, webinarSpeakers.speakerId))
        .where(inArray(webinarSpeakers.webinarId, ids))
        
    : [];
  res.json({
    data: rows.map((row) => publicWebinar(row.w, {
      registrationCount: Number(row.registrationCount || 0),
      series: row.seriesName || '',
      speakers: speakerRows.filter((speaker) => speaker.webinarId === row.w.id),
    })),
  });
}));

router.get('/webinars/:slug', wrap(async (req, res) => {
  const row = (await db.select({w:webinars,series:webinarSeries}).from(webinars).leftJoin(webinarSeries, eq(webinarSeries.id, webinars.seriesId)).where(and(eq(webinars.slug, req.params.slug), eq(webinars.publish, true), sql`${webinars.status} != 'draft'`)))[0];
  if (!row) throw notFound('Webinar not found.');
  const regRows = await db
    .select({ n: count() })
    .from(webinarRegistrations)
    .where(and(eq(webinarRegistrations.webinarId, row.w.id), inArray(webinarRegistrations.status, ['registered', 'attended'])));
  const registrationCount = regRows[0].n;
  const speakerList = (await db
    .select({ name: speakers.name, title: speakers.title, organization: speakers.organization, photo: speakers.photoUrl, bio: speakers.bio })
    .from(webinarSpeakers)
    .innerJoin(speakers, eq(speakers.id, webinarSpeakers.speakerId))
    .where(eq(webinarSpeakers.webinarId, row.w.id))
    );
  res.json({
    data: {
      ...publicWebinar(row.w, { registrationCount, speakers: speakerList, series: row.series?.name || '' }),
      // `series` stays a plain string so any client can render it directly.
      seriesInfo: row.series
        ? { name: row.series.name, weekday: row.series.weekday, startTime: row.series.startTime, timezone: row.series.timezone }
        : null,
      upcomingInSeries: row.series ? nextOccurrences(row.series, 3) : [],
    },
  });
}));

router.post('/webinars/:slug/register', rateLimit({ windowMs: 60 * 60_000, max: 15 }), wrap(async (req, res) => {
  const webinar = (await db.select().from(webinars).where(and(eq(webinars.slug, req.params.slug), eq(webinars.publish, true))))[0];
  if (!webinar) throw notFound('Webinar not found.');
  if (['cancelled', 'completed'].includes(webinar.status)) throw bad('Registration is closed for this webinar.');
  if (webinar.registrationDeadline && isPast(webinar.registrationDeadline)) throw bad('The registration deadline has passed.');
  if (!['registration_open', 'upcoming'].includes(webinar.status)) throw bad('Registration is not open yet.');

  const name = text(req.body.name, { max: 120, field: 'Name', required: true });
  const mail = email(req.body.email);
  const phone = text(req.body.phone, { max: 40, field: 'Phone' });
  const organization = text(req.body.organization, { max: 160, field: 'Organisation' });

  const existing = (await db
    .select()
    .from(webinarRegistrations)
    .where(and(eq(webinarRegistrations.webinarId, webinar.id), eq(webinarRegistrations.email, mail))))[0];
  if (existing) {
    const change = {};
    if (existing.status === 'cancelled') change.status = 'registered';
    // Someone who left without paying may send the TrxID now; one already given is never replaced.
    const ref = text(req.body.paymentRef, { max: 60, field: 'Payment reference' });
    const unpaid = existing.paymentStatus === 'pending';
    if (unpaid && !existing.paymentRef && ref.replace(/[^A-Za-z0-9]/g, '').length >= 6) change.paymentRef = ref;
    if (Object.keys(change).length) await db.update(webinarRegistrations).set(change).where(eq(webinarRegistrations.id, existing.id));
    return res.json({
      ok: true,
      message: change.status ? 'Your registration is active again.'
        : change.paymentRef ? 'We received your payment reference. The team checks it and confirms your seat by email.'
          : 'You are already registered. Check your email, or contact us if you need to change something.',
      // Needed to retry an unpaid checkout; not handed out otherwise.
      ...(unpaid ? { token: existing.token } : {}),
    });
  }

  const takenRows = await db
    .select({ n: count() })
    .from(webinarRegistrations)
    .where(and(eq(webinarRegistrations.webinarId, webinar.id), inArray(webinarRegistrations.status, ['registered', 'attended'])));
  const taken = takenRows[0]?.n ?? 0;
  const full = webinar.capacity > 0 && taken >= webinar.capacity;
  const token = randomToken(18);
  const member = req.user ? (await db.select({ id: members.id }).from(members).where(eq(members.userId, req.user.id)))[0] : null;

  // A paid session needs the sender's transaction id before the seat is held,
  // unless the attendee pays through the bKash gateway (handled after registration).
  const fee = Number(webinar.fee || 0);
  const paymentMethod = text(req.body.paymentMethod, { max: 20, field: 'Payment method' }) || 'manual';
  const paymentRef = text(req.body.paymentRef, { max: 60, field: 'Payment reference' });
  if (fee > 0 && paymentMethod === 'bkash' && !bkash.bkashEnabled()) throw bad('bKash checkout is not available. Send the fee and enter the TrxID.');
  if (fee > 0 && paymentMethod !== 'bkash') {
    if (!paymentRef) throw bad('Send the fee first, then enter the payment reference (TrxID).');
    if (paymentRef.replace(/[^A-Za-z0-9]/g, '').length < 6) throw bad('That payment reference looks too short. Copy the TrxID from your bKash or Nagad message.');
  }

  await db.insert(webinarRegistrations).values({
    id: crypto.randomUUID(),
    webinarId: webinar.id,
    memberId: member?.id || null,
    userId: req.user?.id || null,
    name,
    email: mail,
    phone,
    organization,
    status: full ? 'waitlisted' : 'registered',
    paymentStatus: fee > 0 ? 'pending' : 'free',
    paymentRef: fee > 0 && paymentMethod !== 'bkash' ? paymentRef : '',
    amount: fee,
    token,
  });

  if (req.user) {
    notify(req.user.id, full ? 'Added to the waitlist' : 'Webinar registration confirmed', `${webinar.title} — ${webinar.startsAt} UTC`, `/webinars/${webinar.slug}`, 'webinar');
  }
  notificationsForStaff('New webinar registration', `${name} registered for ${webinar.title}.`, '/admin/webinars');
  audit(req, 'webinar.registration', 'webinar', webinar.id, `${name} (${mail})`);

  await sendMail({
    to: mail,
    subject: full ? `Waitlist: ${webinar.title}` : fee > 0 ? `Registration received: ${webinar.title}` : `Registration confirmed: ${webinar.title}`,
    category: 'webinar_registration',
    body: emailTemplate(full ? 'You are on the waitlist' : fee > 0 ? 'We received your registration' : 'Your webinar seat is confirmed', [
      `Hello ${escapeHtml(name)},`,
      full
        ? `The webinar "${webinar.title}" is full, so you are on the waitlist. We will email you if a seat opens.`
        : fee > 0
          ? `We have your registration for "${webinar.title}". Your seat is confirmed after the payment is checked.`
          : `You are registered for "${webinar.title}".`,
      `Start: ${webinar.startsAt} UTC (${webinar.timezone}). Duration: ${webinar.durationMin} minutes.`,
      fee > 0
        ? 'The join link is emailed once your payment is confirmed.'
        : webinar.meetingUrl ? `Join link: <a href="${webinar.meetingUrl}">${webinar.meetingUrl}</a>` : 'The join link will be sent before the session.',
      fee > 0 && paymentRef ? `We received your payment reference ${escapeHtml(paymentRef)}. The team checks it and confirms your seat by email.` : '',
      `Your registration reference: ${token}`,
    ], { label: 'View the webinar page', url: publicUrl(`/webinars/${webinar.slug}`) }),
  });

  res.status(201).json({
    ok: true,
    waitlisted: full,
    token,
    paymentPending: fee > 0,
    message: full
      ? 'The webinar is full. You are on the waitlist.'
      : fee > 0
        ? 'Registration received. We will check your payment and email you.'
        : 'Registration confirmed. Check your inbox.',
  });
}));

/* -------------------------------- events ------------------------------ */

router.get('/events', wrap(async (req, res) => {
  const where = [eq(events.publish, true), sql`${events.status} != 'draft'`];
  if (req.query.category) where.push(eq(events.category, String(req.query.category)));
  if (req.query.upcoming === '1') where.push(sql`${events.startsAt} >= now()::text`);
  if (req.query.past === '1') where.push(sql`${events.startsAt} < now()::text`);
  const rows = await db
    .select({
      e: events,
      registrationCount: sql`(SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = ${events.id} AND r.status IN ('registered','attended'))`,
    })
    .from(events)
    .where(and(...where))
    .orderBy(asc(sql`${events.startsAt}`))
    .limit(200)
    ;
  res.json({ data: rows.map((row) => publicEvent(row.e, Number(row.registrationCount || 0))) });
}));

router.get('/events/:slug', wrap(async (req, res) => {
  const rows = await db
    .select()
    .from(events)
    .where(and(eq(events.slug, req.params.slug), eq(events.publish, true), sql`${events.status} != 'draft'`));
  const row = rows[0];
  if (!row) throw notFound('Event not found.');
  const takenRows = await db
    .select({ n: count() })
    .from(eventRegistrations)
    .where(and(eq(eventRegistrations.eventId, row.id), inArray(eventRegistrations.status, ['registered', 'attended'])));
  const taken = takenRows[0].n;
  res.json({ data: publicEvent(row, taken) });
}));

router.post('/events/:slug/register', rateLimit({ windowMs: 60 * 60_000, max: 60 }), wrap(async (req, res) => {
  const event = (await db.select().from(events).where(and(eq(events.slug, req.params.slug), eq(events.publish, true))))[0];
  if (!event) throw notFound('Event not found.');
  if (!['registration_open', 'upcoming'].includes(event.status)) throw bad('Registration is not open for this event.');
  if (event.registrationDeadline && isPast(event.registrationDeadline)) throw bad('The registration deadline has passed.');

  const name = text(req.body.name, { max: 120, field: 'Name', required: true });
  const mail = email(req.body.email);
  const phone = text(req.body.phone, { max: 40, field: 'Phone' });
  const organization = text(req.body.organization, { max: 160, field: 'Organisation' });

  const existing = (await db
    .select()
    .from(eventRegistrations)
    .where(and(eq(eventRegistrations.eventId, event.id), eq(eventRegistrations.email, mail))))[0];
  if (existing) {
    // The ticket goes only to its own inbox: knowing someone's email must not reveal it.
    await sendMail({
      to: existing.email,
      subject: `Your ticket: ${event.title}`,
      category: 'event_registration',
      body: emailTemplate('Your ticket', [`Hello ${escapeHtml(existing.name)},`, `Ticket code: <strong>${existing.ticketCode}</strong>`], { label: 'Open ticket', url: publicUrl(`/tickets/${existing.ticketCode}`) }),
    });
    return res.json({ ok: true, message: 'You are already registered. We emailed your ticket again.' });
  }

  const takenRows = await db
    .select({ n: count() })
    .from(eventRegistrations)
    .where(and(eq(eventRegistrations.eventId, event.id), inArray(eventRegistrations.status, ['registered', 'attended'])));
  const taken = takenRows[0]?.n ?? 0;
  const full = event.capacity > 0 && taken >= event.capacity;
  const ticket = `RISY-TKT-${randomToken(9).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)}`;
  const member = req.user ? (await db.select({ id: members.id }).from(members).where(eq(members.userId, req.user.id)))[0] : null;

  await db.insert(eventRegistrations).values({
    id: crypto.randomUUID(),
    eventId: event.id,
    memberId: member?.id || null,
    userId: req.user?.id || null,
    name,
    email: mail,
    phone,
    organization,
    status: full ? 'waitlisted' : 'registered',
    ticketCode: ticket,
  });

  notificationsForStaff('New event registration', `${name} registered for ${event.title}.`, '/admin/events');
  audit(req, 'event.registration', 'event', event.id, `${name} (${mail})`);
  await sendMail({
    to: mail,
    subject: `Ticket: ${event.title}`,
    category: 'event_registration',
    body: emailTemplate(full ? 'You are on the waitlist' : 'Your ticket is ready', [
      `Hello ${escapeHtml(name)},`,
      full ? 'This event is full, so you are on the waitlist.' : `You are registered for "${event.title}".`,
      `Start: ${event.startsAt} UTC. Location: ${event.location || 'To be announced'}.`,
      `Ticket code: <strong>${ticket}</strong>`,
      'Show the QR code on your ticket at the entrance.',
    ], { label: 'Open ticket', url: publicUrl(`/tickets/${ticket}`) }),
  });

  res.status(201).json({ ok: true, ticket, waitlisted: full, message: full ? 'You are on the waitlist.' : 'Your ticket is ready.' });
}));

/* -------------------------------- posts ------------------------------- */

router.get('/posts', wrap(async (req, res) => {
  const { page, limit, offset } = pagination(req, { defaultLimit: 12 });
  const where = [eq(posts.status, 'published'), sql`(${posts.publishAt} IS NULL OR ${posts.publishAt} <= now()::text)`];
  if (req.query.type) where.push(eq(posts.type, String(req.query.type)));
  if (req.query.category) where.push(eq(posts.category, String(req.query.category)));
  if (req.query.tag) where.push(like(posts.tags, `%${req.query.tag}%`));
  if (req.query.q) {
    const term = `%${req.query.q}%`;
    where.push(or(like(posts.title, term), like(posts.excerpt, term), like(posts.body, term)));
  }
  const rows = await db
    .select()
    .from(posts)
    .where(and(...where))
    .orderBy(desc(sql`COALESCE(${posts.publishAt}, ${posts.createdAt})`))
    .limit(limit)
    .offset(offset)
    ;
  const total = (await db.select({ n: count() }).from(posts).where(and(...where)))[0].n;
  paged(res, rows.map(publicPost), total, page, limit);
}));

router.get('/posts/:slug', wrap(async (req, res) => {
  const rows = await db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, req.params.slug), eq(posts.status, 'published')));
  const row = rows[0];
  if (!row) throw notFound('Article not found.');
  const related = (await db
    .select()
    .from(posts)
    .where(and(eq(posts.status, 'published'), eq(posts.type, row.type), sql`${posts.id} != ${row.id}`, or(eq(posts.category, row.category), like(posts.tags, `%${toList(row.tags)[0]}%`))))
    .orderBy(desc(posts.createdAt))
    .limit(3)
    );
  res.json({ data: publicPost(row), related: related.map(publicPost) });
}));

/* ------------------------------ resources ----------------------------- */

router.get('/resources', wrap(async (req, res) => {
  const where = [eq(resources.publish, true)];
  if (req.query.category) where.push(eq(resources.category, String(req.query.category)));
  if (req.query.q) {
    const term = `%${req.query.q}%`;
    where.push(or(like(resources.title, term), like(resources.description, term), like(resources.tags, term)));
  }
  const rows = (await db.select().from(resources).where(and(...where)).orderBy(desc(resources.createdAt)));

  res.json({
    data: rows.map((row) => ({
      id: row.id,
      code: row.code,
      slug: row.slug,
      title: row.title,
      description: row.description,
      category: row.category,
      tags: toList(row.tags),
      size: row.size,
      fileName: row.fileName,
      externalUrl: (row.isPrivate || row.requiresMember) && !req.user ? '' : row.externalUrl,
      isPrivate: !!row.isPrivate,
      requiresMember: !!row.requiresMember,
      downloads: row.downloadCount,
      createdAt: row.createdAt,
    })),
  });
}));

router.get('/gallery', wrap(async (_req, res) => {
  res.json({ data: await db.select({ id: galleryItems.id, title: galleryItems.title, image: galleryItems.imageUrl, category: galleryItems.category }).from(galleryItems).where(eq(galleryItems.publish, true)).orderBy(asc(galleryItems.sortOrder)) });
}));

router.get('/faq', wrap(async (_req, res) => {
  const items = [
    ['What is RisyLab?', 'RisyLab is a youth-led research organisation. Members do research on water, air, waste, materials and public health, and share the results through publications and community programmes.'],
    ['Who can join?', 'Students, researchers and professionals who want to do research can apply. Use the Join page. The membership team reviews each application.'],
    ['Is membership free?', 'Yes. Joining RisyLab is free. Some events may have their own rules, which are shown on the event page.'],
    ['How do I get a member card?', 'After your application is approved, your member profile gets a digital card. You can download the PDF from your member portal.'],
    ['How can I check a member card or certificate?', 'Open the Verify page and scan the QR code, or type the member ID or certificate ID. The page shows whether the document is valid.'],
    ['How do webinars work?', 'Webinars run every week. Open the Webinars page for the schedule, register, and use the join link that you receive by email.'],
    ['How do I get a certificate?', 'Certificates are issued by the organisers after a webinar or event. Each certificate has a unique ID that can be verified on this site.'],
    ['Can I collaborate with RisyLab?', 'Yes. Write to us through the Contact page, or choose the Collaborator option in the Join form.'],
  ];
  res.json({ data: items.map(([question, answer]) => ({ question, answer })) });
}));

/* -------------------------------- search ------------------------------ */

router.get('/search', rateLimit({ windowMs: 60_000, max: 60 }), wrap(async (req, res) => {
  const q = text(req.query.q, { max: 100, field: 'Search' });
  if (q.length < 2) return res.json({ data: [], query: q });
  const term = `%${q}%`;
  const results = [];

  const memberRows = await db.select({ m: members, d: departments })
    .from(members)
    .leftJoin(departments, eq(departments.id, members.departmentId))
    .where(and(eq(members.hidden, false), inArray(members.status, ['active', 'alumni']), or(like(members.fullName, term), like(members.position, term), like(members.skills, term), like(members.researchInterests, term))))
    .limit(6);
  memberRows.forEach((row) => results.push({ type: 'member', title: row.m.fullName, subtitle: row.m.position, url: `/members/${row.m.id}`, image: row.m.photoUrl }));

  const projectRows = await db.select().from(projects).where(and(eq(projects.publish, true), or(like(projects.title, term), like(projects.summary, term), like(projects.domain, term)))).limit(6);
  projectRows.forEach((row) => results.push({ type: 'project', title: row.title, subtitle: row.domain, url: `/projects/${row.slug}`, image: row.imageUrl }));

  const publicationRows = await db.select().from(publications).where(and(eq(publications.publish, true), or(like(publications.title, term), like(publications.venue, term), like(publications.doi, term)))).limit(6);
  publicationRows.forEach((row) => results.push({ type: 'publication', title: row.title, subtitle: row.venue, url: `/publications/${row.slug}`, image: row.imageUrl }));

  const agentRows = await db.select().from(agents).where(and(eq(agents.published, true), or(like(agents.name, term), like(agents.tagline, term), like(agents.capabilities, term)))).limit(6);
  agentRows.forEach((row) => results.push({ type: 'agent', title: row.name, subtitle: row.tagline, url: `/agents/${row.slug}`, image: row.logoUrl }));

  const webinarSearchRows = await db.select().from(webinars).where(and(eq(webinars.publish, true), sql`${webinars.status} != 'draft'`, or(like(webinars.title, term), like(webinars.topic, term), like(webinars.description, term)))).limit(6);
  webinarSearchRows.forEach((row) => results.push({ type: 'webinar', title: row.title, subtitle: row.startsAt, url: `/webinars/${row.slug}`, image: row.posterUrl }));

  const eventSearchRows = await db.select().from(events).where(and(eq(events.publish, true), sql`${events.status} != 'draft'`, or(like(events.title, term), like(events.description, term)))).limit(6);
  eventSearchRows.forEach((row) => results.push({ type: 'event', title: row.title, subtitle: row.location, url: `/events/${row.slug}`, image: row.posterUrl }));

  const postSearchRows = await db.select().from(posts).where(and(eq(posts.status, 'published'), or(like(posts.title, term), like(posts.excerpt, term), like(posts.tags, term)))).limit(6);
  postSearchRows.forEach((row) => results.push({ type: 'post', title: row.title, subtitle: row.type, url: `${row.type === 'blog' ? '/blog' : '/news'}/${row.slug}`, image: row.coverUrl }));

  const resourceSearchRows = await db.select().from(resources).where(and(eq(resources.publish, true), eq(resources.isPrivate, false), or(like(resources.title, term), like(resources.tags, term)))).limit(6);
  resourceSearchRows.forEach((row) => results.push({ type: 'resource', title: row.title, subtitle: row.category, url: '/resources', image: '' }));

  res.json({ query: q, data: results.slice(0, 30) });
}));

/* ----------------------------- newsletter ----------------------------- */

router.post('/newsletter/subscribe', rateLimit({ windowMs: 60 * 60_000, max: 8 }), wrap(async (req, res) => {
  if (req.body.honeypot) return res.json({ ok: true, message: 'Check your inbox to confirm.' });
  const mail = email(req.body.email);
  const name = text(req.body.name, { max: 120, field: 'Name' });

  const existing = (await db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.email, mail)))[0];
  if (existing) {
    return res.json({
      ok: true,
      message: existing.status === 'confirmed' ? 'You are already subscribed.' : 'Check your inbox to confirm your subscription.',
    });
  }

  const token = randomToken(20);
  const subscriberId = crypto.randomUUID();
  await db.insert(newsletterSubscribers).values({
    id: subscriberId,
    email: mail,
    name,
    token,
    status: 'pending',
    source: text(req.body.source, { max: 40, field: 'Source' }) || 'website',
  });

  const result = await sendMail({
    to: mail,
    subject: 'Confirm your RisyLab newsletter subscription',
    category: 'newsletter_optin',
    body: emailTemplate('Confirm your subscription', [
      `Hello ${escapeHtml(name) || 'there'},`,
      'Please confirm that you want to receive RisyLab news, webinar reminders and research updates.',
    ], { label: 'Confirm subscription', url: publicUrl(`/newsletter/confirm?token=${token}`) }),
  });

  // Without a mail provider the person cannot click a confirmation link,
  // so the address is confirmed at once and the list stays usable.
  if (!result.sent) {
    await db.update(newsletterSubscribers)
      .set({ status: 'confirmed', confirmedAt: sql`now()::text` })
      .where(eq(newsletterSubscribers.id, subscriberId));
  }

  res.json({
    ok: true,
    emailConfigured: result.sent,
    message: result.sent
      ? 'Check your inbox to confirm your subscription.'
      : 'You are subscribed. You will get the next update.',
  });
}));

router.get('/newsletter/confirm', wrap(async (req, res) => {
  const token = text(req.query.token, { max: 100, field: 'Token', required: true });
  const row = (await db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.token, token)))[0];
  if (!row) throw notFound('This confirmation link is not valid.');
  await db.update(newsletterSubscribers).set({ status: 'confirmed', confirmedAt: sql`now()::text` }).where(eq(newsletterSubscribers.id, row.id));
  res.json({ ok: true, message: 'Subscription confirmed.' });
}));

router.get('/newsletter/unsubscribe', wrap(async (req, res) => {
  const token = text(req.query.token, { max: 100, field: 'Token', required: true });
  const row = (await db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.token, token)))[0];
  if (!row) throw notFound('This unsubscribe link is not valid.');
  await db.update(newsletterSubscribers).set({ status: 'unsubscribed', unsubscribedAt: sql`now()::text` }).where(eq(newsletterSubscribers.id, row.id));
  res.json({ ok: true, message: 'You have been unsubscribed.' });
}));

/* ------------------------------- contact ------------------------------ */

router.post('/contact', rateLimit({ windowMs: 60 * 60_000, max: 5 }), wrap(async (req, res) => {
  if (req.body.honeypot) return res.json({ ok: true, message: 'Message received.' });
  const name = text(req.body.name, { max: 120, field: 'Name', required: true });
  const mail = email(req.body.email);
  const subject = text(req.body.subject, { max: 160, field: 'Subject' });
  const message = text(req.body.message, { max: 4000, field: 'Message', required: true });

  await db.insert(contactMessages).values({ id: crypto.randomUUID(), name, email: mail, subject, message });
  notificationsForStaff('New contact message', `${name}: ${subject || message.slice(0, 60)}`, '/admin/contact', 'message');

  const result = await sendMail({
    to: await setting('contact_email', 'risylab.info@gmail.com'),
    subject: `Website contact: ${subject || name}`,
    category: 'contact',
    body: emailTemplate('New contact message', [
      `From: ${escapeHtml(name)} &lt;${escapeHtml(mail)}&gt;`,
      `Subject: ${escapeHtml(subject) || '(none)'}`,
      escapeHtml(message).replace(/\n/g, '<br/>'),
    ], { label: 'Reply by email', url: `mailto:${mail}` }),
  });

  res.json({
    ok: true,
    message: result.sent ? 'Message sent. We will reply by email.' : 'Message saved for the team. Email delivery is not configured, so no notification mail went out.',
  });
}));

/* ----------------------------- verification --------------------------- */

router.get('/verify/card/:token', wrap(async (req, res) => {
  const row = (await db
    .select({ m: members, d: departments })
    .from(members)
    .leftJoin(departments, eq(departments.id, members.departmentId))
    .where(or(eq(members.cardToken, req.params.token), eq(members.memberNo, req.params.token))))[0];
  if (!row) return res.json({ valid: false, type: 'member', reason: 'No member card matches this code.' });

  const member = row.m;
  const valid = member.status === 'active' && (!member.expiresOn || new Date(member.expiresOn) >= new Date());
  res.json({
    valid,
    type: 'member',
    reason: valid ? 'Membership is active.' : `Membership is ${member.status}${member.expiresOn ? ` (valid until ${member.expiresOn})` : ''}.`,
    member: {
      name: member.fullName,
      memberNo: member.memberNo,
      position: member.position,
      category: member.category,
      institution: member.institution,
      department: row.d?.name || '',
      photo: member.photoUrl,
      status: member.status,
      joinedOn: member.joinedOn,
      expiresOn: member.expiresOn,
    },
    verifyUrl: publicUrl(`/verify/card/${req.params.token}`),
  });
}));

router.get('/verify/card/:token/qr', wrap(async (req, res) => {
  const url = publicUrl(`/verify/card/${req.params.token}`);
  res.json({ dataUrl: await qrDataUrl(url, 320), url });
}));

router.get('/tickets/:code', wrap(async (req, res) => {
  const row = (await db.select().from(eventRegistrations).where(eq(eventRegistrations.ticketCode, String(req.params.code).toUpperCase())))[0];
  if (!row) throw notFound('Ticket not found.');
  const event = (await db.select().from(events).where(eq(events.id, row.eventId)))[0];
  const certificate = (await db.select().from(certificates)
    .where(and(eq(certificates.eventId, row.eventId), eq(certificates.recipientEmail, row.email), eq(certificates.status, 'valid'))))[0];
  res.set('Cache-Control', 'private, no-store');
  res.json({
    data: {
      code: row.ticketCode, name: row.name, status: row.status, checkedIn: !!row.checkedInAt,
      event: { title: event.title, slug: event.slug, startsAt: event.startsAt, location: event.location },
      qr: await qrDataUrl(row.ticketCode, 420),
      certificate: certificate ? { certNo: certificate.certNo, pdf: `/api/certificates/${certificate.token}/pdf` } : null,
    },
  });
}));

// Only the long random token opens the file; certificate numbers are guessable.
router.get('/certificates/:token/pdf', rateLimit({ windowMs: 10 * 60_000, max: 30 }), wrap(async (req, res) => {
  const row = (await db.select().from(certificates).where(eq(certificates.token, req.params.token)))[0];
  if (!row || row.status !== 'valid') throw notFound('Certificate not found.');
  res.download(await certificateFile(row), `${row.certNo}.pdf`);
}));

router.get('/verify/certificate/:certNo', wrap(async (req, res) => {
  const cert = (await db
    .select()
    .from(certificates)
    .where(or(eq(certificates.certNo, req.params.certNo), eq(certificates.token, req.params.certNo))))[0];
  if (!cert) return res.json({ valid: false, type: 'certificate', reason: 'No certificate matches this ID.' });
  const related = cert.eventId
    ? (await db.select({ title: events.title }).from(events).where(eq(events.id, cert.eventId)))[0]
    : cert.webinarId
      ? (await db.select({ title: webinars.title }).from(webinars).where(eq(webinars.id, cert.webinarId)))[0]
      : null;
  res.json({
    valid: cert.status === 'valid',
    type: 'certificate',
    reason: cert.status === 'valid' ? 'Certificate is valid.' : `Certificate was revoked${cert.revokeReason ? `: ${cert.revokeReason}` : '.'}`,
    certificate: {
      certNo: cert.certNo,
      title: cert.title,
      type: cert.type,
      recipientName: cert.recipientName,
      issuedOn: cert.issuedOn,
      signatory: cert.signatory,
      signatoryTitle: cert.signatoryTitle,
      status: cert.status,
      event: related?.title || '',
    },
  });
}));

/* -------------------------------- forms ------------------------------- */

router.get('/forms/:slug', wrap(async (req, res) => {
  const form = (await db.select().from(forms).where(eq(forms.slug, req.params.slug)))[0];
  if (!form) throw notFound('Form not found.');
  const fields = (await db.select().from(formFields).where(eq(formFields.formId, form.id)).orderBy(asc(formFields.sortOrder))).map(jsonFields);
  const submitted = (await db
    .select({ n: count() })
    .from(formSubmissions)
    .where(and(eq(formSubmissions.formId, form.id), sql`${formSubmissions.status} != 'rejected'`)))[0].n;

  const closedReason = !form.publish ? 'This form is not open.'
    : form.deadline && isPast(form.deadline) ? 'The deadline has passed.'
      : form.maxSubmissions > 0 && submitted >= form.maxSubmissions ? 'This form has reached its submission limit.'
        : '';

  const accounts = form.fee > 0 ? await paymentAccounts() : null;
  const noAccount = accounts && !Object.keys(accounts.numbers).length;

  res.json({
    data: {
      id: form.id,
      code: form.code,
      slug: form.slug,
      title: form.title,
      description: form.description,
      category: form.category,
      confirmationTitle: form.confirmationTitle,
      confirmationMessage: form.confirmationMessage,
      deadline: form.deadline,
      maxSubmissions: form.maxSubmissions,
      submissions: submitted,
      requireLogin: !!form.requireLogin,
      theme: form.theme,
      payment: accounts && !noAccount ? { fee: form.fee, ...accounts } : null,
      open: !closedReason && !noAccount,
      closedReason: closedReason || (noAccount ? 'Payment is not set up for this form yet.' : ''),
      fields,
    },
  });
}));

// Many students share one campus address, so the limit is per network, not per person.
router.post('/forms/:slug/submit', rateLimit({ windowMs: 60 * 60_000, max: 40, message: 'Too many submissions. Try again later.' }), wrap(async (req, res) => {
  // Hidden field: real people leave it empty.
  if (req.body._website) return res.json({ ok: true, message: 'Thank you.' });

  const form = (await db.select().from(forms).where(eq(forms.slug, req.params.slug)))[0];
  if (!form || !form.publish) throw notFound('Form not found.');
  if (form.deadline && isPast(form.deadline)) throw bad('The deadline has passed.');
  if (form.requireLogin && !req.user) throw bad('Sign in to submit this form.');

  const fields = await db.select().from(formFields).where(eq(formFields.formId, form.id)).orderBy(asc(formFields.sortOrder));
  const answers = req.body.answers && typeof req.body.answers === 'object' ? req.body.answers : req.body;
  const clean = {};
  const errors = [];

  for (const field of fields) {
    const conditional = json(field.conditional, {});
    const active = !conditional.field
      || String(answers[conditional.field] ?? '').toLowerCase() === String(conditional.equals ?? '').toLowerCase();
    if (!active || field.type === 'heading') continue;

    let value = answers[field.name];
    if (field.type === 'checkbox') {
      value = Array.isArray(value) ? value.map(String).slice(0, 20) : [];
    } else if (field.type === 'consent') {
      value = value === true || value === 'true' || value === 'on';
    } else if (field.type === 'file') {
      errors.push('File upload is not enabled for this form yet. Remove the file field or contact us.');
      continue;
    } else if (field.type === 'photo') {
      value = typeof value === 'string' ? value : '';
    } else {
      value = typeof value === 'string' ? value.trim() : value === undefined || value === null ? '' : String(value).trim();
    }

    const empty = Array.isArray(value) ? value.length === 0 : value === '' || value === false;
    if (field.required && empty) {
      errors.push(`${field.label} is required.`);
      continue;
    }
    if (empty) {
      clean[field.name] = value;
      continue;
    }

    // A photo arrives as a data URL; it is written to disk and replaced by its public link.
    if (field.type === 'photo') {
      const match = String(value).match(/^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        errors.push(`${field.label} must be a JPG, PNG or WebP image.`);
        continue;
      }
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 2_500_000) {
        errors.push(`${field.label} is too large. Use an image under 2 MB.`);
        continue;
      }
      const extension = match[1] === 'jpeg' ? 'jpg' : match[1];
      const folder = join(STORAGE_DIR, 'public', 'media', 'forms');
      mkdirSync(folder, { recursive: true });
      const fileName = `${crypto.randomUUID()}.${extension}`;
      writeFileSync(join(folder, fileName), buffer);
      value = `/media/media/forms/${fileName}`;
    }

    if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(value))) errors.push(`${field.label} is not a valid email.`);
    if (field.type === 'phone' && !/^[+0-9 ()-]{6,20}$/.test(String(value))) errors.push(`${field.label} is not a valid phone number.`);
    if (field.type === 'number' && !Number.isFinite(Number(value))) errors.push(`${field.label} must be a number.`);
    if (field.type === 'date' && Number.isNaN(new Date(String(value)).getTime())) errors.push(`${field.label} is not a valid date.`);
    const problem = answerProblem(field, value, json(field.options, []), json(field.validation, {}));
    if (problem) errors.push(problem);
    if (value === false && field.type === 'consent') errors.push(`${field.label} must be accepted.`);
    if (String(value).length > 5000) errors.push(`${field.label} is too long.`);
    clean[field.name] = value;
  }

  // The amount always comes from the form, never from the browser.
  let payment = {};
  if (form.fee > 0) {
    const sent = req.body.payment && typeof req.body.payment === 'object' ? req.body.payment : {};
    const { numbers } = await paymentAccounts();
    const method = String(sent.method || '');
    const sender = String(sent.sender || '').replace(/[\s-]/g, '');
    const ref = String(sent.trxId || '').trim().toUpperCase();
    if (!numbers[method]) errors.push('Choose how you sent the money.');
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(sender)) errors.push('Enter the mobile number you paid from.');
    if (!/^[A-Z0-9]{6,20}$/.test(ref)) errors.push('Enter the transaction ID (TrxID) from your payment message.');
    else {
      const used = (await db.select({ id: formSubmissions.id }).from(formSubmissions)
        .where(and(eq(formSubmissions.paymentRef, ref), sql`${formSubmissions.status} != 'rejected'`)))[0];
      if (used) errors.push('This transaction ID has already been used.');
    }
    payment = { paymentStatus: 'pending', paymentMethod: method, paymentSender: sender, paymentRef: ref, amount: form.fee };
  }

  if (errors.length) throw bad('Please check the form.', errors);

  const name = clean.full_name || clean.name || 'Applicant';
  const mail = String(clean.email || '').toLowerCase();
  if (form.onePerEmail && mail) {
    const duplicate = (await db
      .select({ id: formSubmissions.id })
      .from(formSubmissions)
      .where(and(eq(formSubmissions.formId, form.id), eq(formSubmissions.applicantEmail, mail), sql`${formSubmissions.status} IN ('pending','under_review','approved')`)))[0];
    if (duplicate) throw conflict('You already submitted this form. We will contact you by email.');
  }

  const submittedRows = await db
    .select({ n: count() })
    .from(formSubmissions)
    .where(and(eq(formSubmissions.formId, form.id), sql`${formSubmissions.status} != 'rejected'`));
  const submitted = submittedRows[0]?.n ?? 0;
  if (form.maxSubmissions > 0 && submitted >= form.maxSubmissions) throw bad('This form has reached its submission limit.');

  const member = req.user ? (await db.select({ id: members.id }).from(members).where(eq(members.userId, req.user.id)))[0] : null;
  const code = await createCode('RISY-APP-', formSubmissions, formSubmissions.code);

  await db.insert(formSubmissions).values({
    id: crypto.randomUUID(),
    formId: form.id,
    code,
    applicantName: String(name).slice(0, 120),
    applicantEmail: mail,
    memberId: member?.id || null,
    userId: req.user?.id || null,
    data: JSON.stringify(clean),
    status: 'pending',
    ...payment,
  });

  notificationsForStaff('New application', `${name} submitted “${form.title}”.`, '/admin/applications');
  audit(req, 'form.submission', 'form', form.id, `${name} (${mail})`);
  if (req.user) notify(req.user.id, 'Application received', `${form.title} — reference ${code}`, '/portal', 'application');
  if (mail) {
    sendMail({
      to: mail,
      subject: `We received your ${form.title} application`,
      category: 'application_received',
      body: emailTemplate(form.confirmationTitle, [
        `Hello ${escapeHtml(name)},`,
        form.confirmationMessage,
        payment.paymentRef ? `We received your transaction ID ${payment.paymentRef}. We will check the payment and email you.` : '',
        `Your reference: <strong>${code}</strong>`,
      ], { label: 'Visit RisyLab', url: publicUrl('/') }),
    });
  }

  res.status(201).json({ ok: true, code, title: form.confirmationTitle, message: form.confirmationMessage });
}));

export default router;
