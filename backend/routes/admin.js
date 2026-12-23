import { Router } from 'express';
import { paymentAccounts } from '../lib/formPayment.js';
import { certificateFile } from '../lib/certificateFile.js';
import { CHOICE_TYPES, readRules } from '../lib/formRules.js';
import { csvColumns, summarise } from '../lib/formSummary.js';
import { and, asc, count, desc, eq, gte, inArray, like, or, sql } from 'drizzle-orm';
import { existsSync, mkdirSync, renameSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import {
  db, schema, id, now, STORAGE_DIR, setSetting, pool,
} from '../db/index.js';
import {
  audit, can, createCode, randomToken, requireAuth, requireStaff, uniqueSlug,
  PERMISSIONS, ROLE_LABELS, clearPermissionCache,
} from '../lib/auth.js';
import {
  bad, bool, conflict, csv, dateTime, email, int, isoDate, jsonFields, list, notFound,
  oneOf, paged, pagination, sendCsv, text, wrap,
} from '../lib/util.js';
import { memberCardPdf, publicUrl, qrDataUrl } from '../lib/documents.js';
import { emailTemplate, mailerStatus, outboxStats, retryFailedEmails, sendMail } from '../lib/mail.js';
import { automationStatus, issueEventCertificates, runAutomation } from '../lib/automation.js';
import { mediaUpload, resourceUpload } from '../lib/upload.js';
import { bumpDataVersion } from '../lib/dataVersion.js';
import { cloudinaryConfigured, cloudinaryPublicId, destroyFromCloudinary, uploadToCloudinary } from '../lib/cloudinary.js';

const router = Router();

// Bump the chatbot facts cache version whenever an admin mutates data.
router.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 400) bumpDataVersion();
    });
  }
  next();
});

const {
  members, departments, teams, teamMembers, projects, projectMembers, publications, agents, agentVersions,
  speakers, webinars, webinarSeries, webinarSpeakers, webinarRegistrations, events, eventRegistrations,
  forms, formFields, formSubmissions, posts, resources, galleryItems, newsletterSubscribers, contactMessages,
  certificates, certificateTemplates, users, settings, auditLogs, pageViews, emailOutbox, notifications, media,
} = schema;

router.use(requireAuth, requireStaff);

const clean = (value) => (value === null || value === undefined ? '' : String(value).trim());
const toList = (value) => String(value || '').split(',').map((item) => item.trim()).filter(Boolean);

/* ------------------------------------------------------------------ *
 * Field coercion
 * ------------------------------------------------------------------ */

function coerce(field, raw) {
  const name = field.label || 'Value';
  switch (field.type) {
    case 'bool':
      return bool(raw);
    case 'int':
      return int(raw, { min: field.min ?? 0, max: field.max ?? 1_000_000, fallback: field.fallback ?? 0 });
    case 'text':
      return text(raw, { max: field.max || 5000, field: name, required: !!field.required });
    default:
      return raw;
  }
}

function buildValues(config, body, { partial = false } = {}) {
  const values = {};
  for (const [key, field] of Object.entries(config.fields)) {
    if (body[key] === undefined) {
      if (field.required && !partial) values[key] = coerce(field, '');
      continue;
    }
    values[key] = coerce(field, body[key]);
  }
  return values;
}

/* ------------------------------------------------------------------ *
 * Resource definitions
 * ------------------------------------------------------------------ */

const baseSearch = (columns) => columns;

const RESOURCES = {
  members: {
    table: members, permission: 'members', prefix: 'RISY-M-', codeColumn: members.memberNo, codeKey: 'memberNo',
    search: ['fullName', 'position', 'institution', 'publicEmail', 'memberNo'],
    filters: { status: members.status, category: members.category },
    order: [asc(members.sortOrder), asc(members.fullName)],
    beforeCreate: (values) => ({
      ...values,
      cardToken: randomToken(16),
      joinedOn: values.joinedOn || new Date().toISOString().slice(0, 10),
    }),
    fields: {
      fullName: { type: 'text', required: true, max: 120, label: 'Full name' },
      photoUrl: { type: 'text', max: 500 },
      position: { type: 'text', max: 160 },
      departmentId: { type: 'text', max: 80 },
      institution: { type: 'text', max: 200 },
      bio: { type: 'text', max: 5000 },
      skills: { type: 'text', max: 1000 },
      researchInterests: { type: 'text', max: 1000 },
      publicEmail: { type: 'text', max: 200 },
      emailPublic: { type: 'bool' },
      phone: { type: 'text', max: 40 },
      githubUrl: { type: 'text', max: 300 },
      linkedinUrl: { type: 'text', max: 300 },
      scholarUrl: { type: 'text', max: 300 },
      websiteUrl: { type: 'text', max: 300 },
      joinedOn: { type: 'text', max: 20 },
      category: { type: 'text', max: 30 },
      status: { type: 'text', max: 30 },
      expiresOn: { type: 'text', max: 20 },
      hidden: { type: 'bool' },
      sortOrder: { type: 'int', max: 9999 },
    },
  },
  projects: {
    table: projects, permission: 'projects', prefix: 'RISY-PRJ-', codeColumn: projects.code, codeKey: 'code', slugFrom: 'title',
    search: ['title', 'summary', 'domain'],
    filters: { status: projects.status, domain: projects.domain },
    order: [asc(projects.sortOrder), desc(projects.createdAt)],
    fields: {
      title: { type: 'text', required: true, max: 200, label: 'Title' },
      summary: { type: 'text', max: 600 },
      description: { type: 'text', max: 20000 },
      domain: { type: 'text', max: 120 },
      status: { type: 'text', max: 30 },
      leadMemberId: { type: 'text', max: 80 },
      startOn: { type: 'text', max: 20 },
      endOn: { type: 'text', max: 20 },
      technologies: { type: 'text', max: 600 },
      githubUrl: { type: 'text', max: 300 },
      demoUrl: { type: 'text', max: 300 },
      imageUrl: { type: 'text', max: 500 },
      gallery: { type: 'text', max: 4000 },
      publish: { type: 'bool' },
      featured: { type: 'bool' },
      sortOrder: { type: 'int', max: 9999 },
    },
  },
  publications: {
    table: publications, permission: 'publications', prefix: 'RISY-PUB-', codeColumn: publications.code, codeKey: 'code', slugFrom: 'title',
    search: ['title', 'authors', 'venue', 'doi'],
    filters: { domain: publications.domain },
    order: [desc(publications.publishedOn), asc(publications.sortOrder)],
    fields: {
      title: { type: 'text', required: true, max: 300, label: 'Title' },
      authors: { type: 'text', max: 1000 },
      abstract: { type: 'text', max: 8000 },
      venue: { type: 'text', max: 300 },
      doi: { type: 'text', max: 200 },
      publishedOn: { type: 'text', max: 20 },
      domain: { type: 'text', max: 120 },
      pdfUrl: { type: 'text', max: 500 },
      externalUrl: { type: 'text', max: 500 },
      citation: { type: 'text', max: 2000 },
      imageUrl: { type: 'text', max: 500 },
      publish: { type: 'bool' },
      featured: { type: 'bool' },
      sortOrder: { type: 'int', max: 9999 },
    },
  },
  posts: {
    table: posts, permission: 'posts', prefix: 'RISY-POST-', codeColumn: posts.code, codeKey: 'code', slugFrom: 'title',
    search: ['title', 'excerpt', 'category'],
    filters: { type: posts.type, status: posts.status },
    order: [desc(posts.createdAt)],
    fields: {
      type: { type: 'text', required: true, max: 20 },
      title: { type: 'text', required: true, max: 200, label: 'Title' },
      excerpt: { type: 'text', max: 600 },
      body: { type: 'text', max: 40000 },
      coverUrl: { type: 'text', max: 500 },
      author: { type: 'text', max: 120 },
      category: { type: 'text', max: 80 },
      tags: { type: 'text', max: 400 },
      status: { type: 'text', max: 20 },
      publishAt: { type: 'text', max: 30 },
      seoTitle: { type: 'text', max: 200 },
      seoDescription: { type: 'text', max: 400 },
      featured: { type: 'bool' },
    },
  },
  agents: {
    table: agents, permission: 'agents', prefix: 'RISY-AGT-', codeColumn: agents.code, codeKey: 'code', slugFrom: 'name',
    search: ['name', 'tagline', 'category'],
    filters: { status: agents.status, category: agents.category },
    order: [asc(agents.sortOrder), asc(agents.name)],
    fields: {
      name: { type: 'text', required: true, max: 120, label: 'Name' },
      tagline: { type: 'text', max: 300 },
      description: { type: 'text', max: 12000 },
      category: { type: 'text', max: 40 },
      capabilities: { type: 'text', max: 800 },
      version: { type: 'text', max: 20 },
      status: { type: 'text', max: 30 },
      integrationStatus: { type: 'text', max: 30 },
      docs: { type: 'text', max: 8000 },
      docsUrl: { type: 'text', max: 400 },
      accessUrl: { type: 'text', max: 400 },
      maintainer: { type: 'text', max: 120 },
      developer: { type: 'text', max: 120 },
      logoUrl: { type: 'text', max: 400 },
      published: { type: 'bool' },
      sortOrder: { type: 'int', max: 9999 },
    },
  },
  webinars: {
    table: webinars, permission: 'webinars', prefix: 'RISY-WEB-', codeColumn: webinars.code, codeKey: 'code', slugFrom: 'title',
    search: ['title', 'topic', 'category'],
    filters: { status: webinars.status, category: webinars.category },
    order: [desc(webinars.startsAt)],
    fields: {
      title: { type: 'text', required: true, max: 200, label: 'Title' },
      description: { type: 'text', max: 12000 },
      topic: { type: 'text', max: 300 },
      category: { type: 'text', max: 40 },
      seriesId: { type: 'text', max: 60 },
      startsAt: { type: 'text', required: true, max: 30, label: 'Start time (UTC)' },
      endsAt: { type: 'text', max: 30 },
      timezone: { type: 'text', max: 60 },
      durationMin: { type: 'int', min: 5, max: 600, fallback: 60 },
      registrationUrl: { type: 'text', max: 400 },
      meetingUrl: { type: 'text', max: 400 },
      posterUrl: { type: 'text', max: 500 },
      capacity: { type: 'int', max: 10000 },
      fee: { type: 'int', min: 0, max: 100000, fallback: 0 },
      status: { type: 'text', max: 30 },
      registrationDeadline: { type: 'text', max: 30 },
      recordingUrl: { type: 'text', max: 400 },
      certificateEnabled: { type: 'bool' },
      publish: { type: 'bool' },
    },
  },
  series: {
    table: webinarSeries, permission: 'webinars',
    search: ['name', 'timezone'],
    order: [asc(webinarSeries.name)],
    fields: {
      name: { type: 'text', required: true, max: 120, label: 'Name' },
      weekday: { type: 'int', min: 0, max: 6, fallback: 6 },
      startTime: { type: 'text', max: 5 },
      timezone: { type: 'text', max: 60 },
      durationMin: { type: 'int', min: 5, max: 600, fallback: 60 },
      description: { type: 'text', max: 2000 },
      active: { type: 'bool' },
    },
  },
  events: {
    table: events, permission: 'events', prefix: 'RISY-EVT-', codeColumn: events.code, codeKey: 'code', slugFrom: 'title',
    search: ['title', 'location', 'category'],
    filters: { status: events.status, category: events.category },
    order: [desc(events.startsAt)],
    fields: {
      title: { type: 'text', required: true, max: 200, label: 'Title' },
      description: { type: 'text', max: 12000 },
      category: { type: 'text', max: 40 },
      startsAt: { type: 'text', required: true, max: 30, label: 'Start time (UTC)' },
      endsAt: { type: 'text', max: 30 },
      location: { type: 'text', max: 200 },
      mode: { type: 'text', max: 30 },
      posterUrl: { type: 'text', max: 500 },
      capacity: { type: 'int', max: 10000 },
      registrationDeadline: { type: 'text', max: 30 },
      meetingUrl: { type: 'text', max: 400 },
      status: { type: 'text', max: 30 },
      publish: { type: 'bool' },
      gallery: { type: 'text', max: 4000 },
      certificateEnabled: { type: 'bool' },
    },
  },
  resources: {
    table: resources, permission: 'resources', prefix: 'RISY-RES-', codeColumn: resources.code, codeKey: 'code', slugFrom: 'title',
    search: ['title', 'description', 'category'],
    filters: { category: resources.category },
    order: [desc(resources.createdAt)],
    fields: {
      title: { type: 'text', required: true, max: 200, label: 'Title' },
      description: { type: 'text', max: 4000 },
      category: { type: 'text', max: 60 },
      tags: { type: 'text', max: 400 },
      fileName: { type: 'text', max: 300 },
      mime: { type: 'text', max: 120 },
      size: { type: 'int', max: 100_000_000 },
      externalUrl: { type: 'text', max: 500 },
      isPrivate: { type: 'bool' },
      requiresMember: { type: 'bool' },
      publish: { type: 'bool' },
    },
  },
  gallery: {
    table: galleryItems, permission: 'gallery', prefix: null,
    search: ['title', 'category'],
    filters: { category: galleryItems.category },
    order: [asc(galleryItems.sortOrder)],
    fields: {
      title: { type: 'text', max: 200 },
      imageUrl: { type: 'text', required: true, max: 500, label: 'Image URL' },
      category: { type: 'text', max: 80 },
      sortOrder: { type: 'int', max: 9999 },
      publish: { type: 'bool' },
    },
  },
  teams: {
    table: teams, permission: 'teams', prefix: null, slugFrom: 'name',
    search: ['name', 'description'],
    filters: { kind: teams.kind },
    order: [asc(teams.sortOrder), asc(teams.name)],
    fields: {
      name: { type: 'text', required: true, max: 120, label: 'Name' },
      kind: { type: 'text', max: 30 },
      description: { type: 'text', max: 3000 },
      departmentId: { type: 'text', max: 80 },
      leadMemberId: { type: 'text', max: 80 },
      sortOrder: { type: 'int', max: 9999 },
    },
  },
  departments: {
    table: departments, permission: 'teams', prefix: null, slugFrom: 'name',
    search: ['name', 'description'],
    order: [asc(departments.sortOrder)],
    fields: {
      name: { type: 'text', required: true, max: 120, label: 'Name' },
      description: { type: 'text', max: 2000 },
      sortOrder: { type: 'int', max: 9999 },
    },
  },
  speakers: {
    table: speakers, permission: 'speakers', prefix: null,
    search: ['name', 'title', 'organization'],
    order: [asc(speakers.name)],
    fields: {
      name: { type: 'text', required: true, max: 120, label: 'Name' },
      title: { type: 'text', max: 160 },
      organization: { type: 'text', max: 160 },
      bio: { type: 'text', max: 4000 },
      photoUrl: { type: 'text', max: 500 },
      email: { type: 'text', max: 200 },
      linkedinUrl: { type: 'text', max: 300 },
    },
  },
  forms: {
    table: forms, permission: 'forms', prefix: 'RISY-FORM-', codeColumn: forms.code, codeKey: 'code', slugFrom: 'title',
    search: ['title', 'category'],
    order: [desc(forms.createdAt)],
    fields: {
      title: { type: 'text', required: true, max: 200, label: 'Title' },
      description: { type: 'text', max: 3000 },
      category: { type: 'text', max: 40 },
      confirmationTitle: { type: 'text', max: 160 },
      confirmationMessage: { type: 'text', max: 1000 },
      deadline: { type: 'text', max: 30 },
      maxSubmissions: { type: 'int', max: 100000 },
      onePerEmail: { type: 'bool' },
      requireLogin: { type: 'bool' },
      publish: { type: 'bool' },
      theme: { type: 'text', max: 20 },
      fee: { type: 'int', min: 0, max: 100000, fallback: 0 },
    },
  },
};

function requirePermission(permission) {
  return (req, res, next) => {
    if (!can(req.user, permission)) return res.status(403).json({ error: 'You do not have permission for this action.' });
    next();
  };
}

/* ------------------------------------------------------------------ *
 * Dashboard and analytics
 * ------------------------------------------------------------------ */

const n = async (table, where) => {
  let query = db.select({ n: count() }).from(table);
  if (where) query = query.where(where);
  const rows = await query;
  return rows[0].n;
};

router.get('/dashboard', wrap(async (req, res) => {
  const weekAgo = new Date(Date.now() - 6 * 86_400_000).toISOString().slice(0, 10);
  const nextWebinar = (await db.select().from(webinars)
    .where(and(eq(webinars.publish, true), gte(webinars.startsAt, now())))
    .orderBy(asc(webinars.startsAt)))[0];
  const recentAudit = (await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(8));
  const views = (await db.select({ n: count() }).from(pageViews).where(gte(pageViews.createdAt, weekAgo)))[0].n;

  res.json({
    counts: {
      members: await n(members),
      activeMembers: await n(members, eq(members.status, 'active')),
      applications: await n(formSubmissions, eq(formSubmissions.status, 'pending')),
      submissionTotal: await n(formSubmissions),
      webinars: await n(webinars),
      events: await n(events),
      projects: await n(projects),
      publications: await n(publications),
      posts: await n(posts),
      certificates: await n(certificates, eq(certificates.status, 'valid')),
      messages: await n(contactMessages, eq(contactMessages.status, 'new')),
      subscribers: await n(newsletterSubscribers, eq(newsletterSubscribers.status, 'confirmed')),
      viewsWeek: views,
      pendingPayments: can(req.user, 'webinars.registrations')
        ? await n(webinarRegistrations, sql`${webinarRegistrations.paymentStatus} = 'pending' AND ${webinarRegistrations.status} != 'cancelled'`)
        : 0,
      formPayments: can(req.user, 'applications.read')
        ? await n(formSubmissions, sql`${formSubmissions.paymentStatus} = 'pending' AND ${formSubmissions.status} != 'rejected'`)
        : 0,
    },
    nextWebinar: nextWebinar ? { title: nextWebinar.title, startsAt: nextWebinar.startsAt, slug: nextWebinar.slug } : null,
    recentAudit: can(req.user, 'audit.read') ? recentAudit : [],
    mail: await outboxStats(),
    can: req.user.permissions,
  });
}));

router.get('/analytics', requirePermission('analytics.read'), wrap(async (req, res) => {
  const days = int(req.query.days, { min: 7, max: 90, fallback: 30 });
  const since = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  const daily = (await pool.query(`SELECT date(created_at) AS day, COUNT(*) AS views FROM page_views WHERE date(created_at) >= $1 GROUP BY day ORDER BY day`, [since])).rows;
  const topPages = (await pool.query(`SELECT path, COUNT(*) AS views FROM page_views WHERE date(created_at) >= $1 GROUP BY path ORDER BY views DESC LIMIT 12`, [since])).rows;
  const byStatus = await db.select({ status: members.status, n: count() }).from(members).groupBy(members.status);
  const submissions = await db.select({ status: formSubmissions.status, n: count() }).from(formSubmissions).groupBy(formSubmissions.status);
  const registrations = [
    { kind: 'webinar', n: await n(webinarRegistrations) },
    { kind: 'event', n: await n(eventRegistrations) },
  ];
  res.json({ days, daily, topPages, membersByStatus: byStatus, submissionsByStatus: submissions, registrations });
}));

router.get('/analytics/export', requirePermission('analytics.export'), wrap(async (req, res) => {
  const rows = (await pool.query(`SELECT date(created_at) AS day, path, COUNT(*) AS views FROM page_views GROUP BY day, path ORDER BY day DESC`)).rows;
  sendCsv(res, 'page-views.csv', csv(rows, [
    { key: 'day', label: 'Date' }, { key: 'path', label: 'Path' }, { key: 'views', label: 'Views' },
  ]));
}));

/* ------------------------------------------------------------------ *
 * Generic CRUD
 * ------------------------------------------------------------------ */

const speakerIdsOf = async (webinarId) => (await db.select({ id: webinarSpeakers.speakerId }).from(webinarSpeakers).where(eq(webinarSpeakers.webinarId, webinarId))).map((row) => row.id);

/** Replaces the speaker list of a webinar. Unknown or duplicate ids are ignored. */
async function syncWebinarSpeakers(webinarId, list) {
  await db.delete(webinarSpeakers).where(eq(webinarSpeakers.webinarId, webinarId));
  const clean = [...new Set((Array.isArray(list) ? list : []).map((id) => String(id)).filter(Boolean))].slice(0, 12);
  for (const speakerId of clean) {
    try {
      const exists = (await db.select({ id: speakers.id }).from(speakers).where(eq(speakers.id, speakerId)))[0];
      if (exists) await db.insert(webinarSpeakers).values({ webinarId, speakerId });
    } catch {
      /* a bad link must not block the webinar save */
    }
  }
  return clean;
}

const withSpeakerIds = async (name, row) => (name === 'webinars' && row ? { ...jsonFields(row), speakerIds: await speakerIdsOf(row.id) } : jsonFields(row));

for (const [name, config] of Object.entries(RESOURCES)) {
  const readPermission = `${config.permission}.read`;
  const writePermission = `${config.permission}.write`;

  router.get(`/${name}`, requirePermission(readPermission), wrap(async (req, res) => {
    const { page, limit, offset } = pagination(req, { defaultLimit: 20, maxLimit: 200 });
    const where = [];
    for (const [param, column] of Object.entries(config.filters || {})) {
      if (req.query[param]) where.push(eq(column, String(req.query[param])));
    }
    const term = clean(req.query.q);
    if (term) where.push(or(...config.search.map((key) => like(config.table[key], `%${term}%`))));
    const clause = where.length ? and(...where) : undefined;
    const rows = await db.select().from(config.table)
      .where(clause).orderBy(...config.order).limit(limit).offset(offset);
    const total = (await db.select({ n: count() }).from(config.table).where(clause))[0].n;
    res.json({ data: rows.map(jsonFields), pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
  }));

  router.get(`/${name}/:recordId`, requirePermission(readPermission), wrap(async (req, res) => {
    const row = (await db.select().from(config.table).where(eq(config.table.id, req.params.recordId)))[0];
    if (!row) throw notFound('Record not found.');
    res.json({ data: await withSpeakerIds(name, row) });
  }));

  router.post(`/${name}`, requirePermission(writePermission), wrap(async (req, res) => {
    const values = buildValues(config, req.body);
    const recordId = id();
    const created = { id: recordId, ...values };
    if (config.codeColumn) created[config.codeKey] = await createCode(config.prefix, config.table, config.codeColumn);
    if (config.slugFrom) created.slug = await uniqueSlug(config.table, config.table.slug, values[config.slugFrom] || name);
    Object.assign(created, config.beforeCreate ? config.beforeCreate(created) : {});
    await db.insert(config.table).values(created);
    if (name === 'webinars') await syncWebinarSpeakers(recordId, req.body.speakerIds);
    audit(req, `${name}.create`, name, recordId, values.title || values.fullName || values.name || '');
    const row = (await db.select().from(config.table).where(eq(config.table.id, recordId)))[0];
    res.status(201).json({ data: await withSpeakerIds(name, row) });
  }));

  router.patch(`/${name}/:recordId`, requirePermission(writePermission), wrap(async (req, res) => {
    const existing = (await db.select().from(config.table).where(eq(config.table.id, req.params.recordId)))[0];
    if (!existing) throw notFound('Record not found.');
    const values = buildValues(config, req.body, { partial: true });
    if (config.table.updatedAt) values.updatedAt = now();
    if (Object.keys(values).length) await db.update(config.table).set(values).where(eq(config.table.id, existing.id));
    if (name === 'webinars' && Array.isArray(req.body.speakerIds)) await syncWebinarSpeakers(existing.id, req.body.speakerIds);
    audit(req, `${name}.update`, name, existing.id, Object.keys(values).join(','));
    const row = (await db.select().from(config.table).where(eq(config.table.id, existing.id)))[0];
    res.json({ data: await withSpeakerIds(name, row) });
  }));

  router.delete(`/${name}/:recordId`, requirePermission(writePermission), wrap(async (req, res) => {
    try {
      await db.delete(config.table).where(eq(config.table.id, req.params.recordId));
    } catch (error) {
      throw conflict('This record is still used by other records. Remove those links first.');
    }
    audit(req, `${name}.delete`, name, req.params.recordId);
    res.json({ ok: true });
  }));
}

/* ------------------------------------------------------------------ *
 * Member options, card PDF, renewal and approval
 * ------------------------------------------------------------------ */

router.get('/options', wrap(async (_req, res) => {
  res.json({
    members: await db.select({ id: members.id, name: members.fullName, memberNo: members.memberNo }).from(members).orderBy(asc(members.fullName)),
    departments: await db.select({ id: departments.id, name: departments.name }).from(departments),
    series: await db.select({ id: webinarSeries.id, name: webinarSeries.name }).from(webinarSeries),
    events: await db.select({ id: events.id, title: events.title }).from(events),
    webinars: await db.select({ id: webinars.id, title: webinars.title }).from(webinars),
    templates: await db.select().from(certificateTemplates),
    roles: Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label })),
  });
}));

router.post('/members/:recordId/card', wrap(async (req, res) => {
  if (!can(req.user, 'members.card')) return res.status(403).json({ error: 'You do not have permission for this action.' });
  const member = (await db.select().from(members).where(eq(members.id, req.params.recordId)))[0];
  if (!member) throw notFound('Member not found.');
  if (!member.cardToken) {
    await db.update(members).set({ cardToken: randomToken(16) }).where(eq(members.id, member.id));
    member.cardToken = (await db.select({ t: members.cardToken }).from(members).where(eq(members.id, member.id)))[0].t;
  }
  const photoPath = member.photoUrl.startsWith('/media/')
    ? join(STORAGE_DIR, 'public', member.photoUrl.replace(/^\/media\//, ''))
    : null;
  const file = await memberCardPdf(
    {
      id: member.id, full_name: member.fullName, member_no: member.memberNo, position: member.position,
      institution: member.institution, category: member.category, joined_on: member.joinedOn,
      expires_on: member.expiresOn, status: member.status,
    },
    { verifyUrl: publicUrl(`/verify/card/${member.cardToken}`), photoPath: photoPath && existsSync(photoPath) ? photoPath : null },
  );
  audit(req, 'members.card', 'member', member.id);
  res.download(file, `${member.memberNo}.pdf`);
}));

/* ------------------------------------------------------------------ *
 * Applications (form submissions)
 * ------------------------------------------------------------------ */

router.get('/submissions', requirePermission('applications.read'), wrap(async (req, res) => {
  const { page, limit, offset } = pagination(req, { defaultLimit: 20, maxLimit: 100 });
  const where = [];
  if (req.query.status) where.push(eq(formSubmissions.status, String(req.query.status)));
  if (req.query.formId) where.push(eq(formSubmissions.formId, String(req.query.formId)));
  const term = clean(req.query.q);
  if (term) where.push(or(
    like(formSubmissions.applicantName, `%${term}%`),
    like(formSubmissions.applicantEmail, `%${term}%`),
    like(formSubmissions.code, `%${term}%`),
  ));
  const clause = where.length ? and(...where) : undefined;
  const rows = (await db.select().from(formSubmissions).where(clause)
    .orderBy(desc(formSubmissions.createdAt)).limit(limit).offset(offset));
  const total = (await db.select({ n: count() }).from(formSubmissions).where(clause))[0].n;
  const owners = Object.fromEntries((await db.select({ id: forms.id, title: forms.title, category: forms.category }).from(forms)).map((form) => [form.id, form]));
  res.json({
    data: rows.map((row) => ({ ...jsonFields(row), formTitle: owners[row.formId]?.title || '', formCategory: owners[row.formId]?.category || '' })),
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
}));

router.get('/submissions/:recordId', requirePermission('applications.read'), wrap(async (req, res) => {
  const row = (await db.select().from(formSubmissions).where(eq(formSubmissions.id, req.params.recordId)))[0];
  if (!row) throw notFound('Application not found.');
  const form = (await db.select().from(forms).where(eq(forms.id, row.formId)))[0];
  const fields = (await db.select().from(formFields).where(eq(formFields.formId, row.formId)).orderBy(asc(formFields.sortOrder)));
  res.json({ data: { ...jsonFields(row), formTitle: form?.title || '', formCategory: form?.category || '', fields } });
}));

router.patch('/submissions/:recordId/payment', requirePermission('applications.review'), wrap(async (req, res) => {
  const row = (await db.select().from(formSubmissions).where(eq(formSubmissions.id, req.params.recordId)))[0];
  if (!row) throw notFound('Application not found.');
  if (row.paymentStatus === 'free') throw bad('This response has no payment.');
  const paymentStatus = oneOf(req.body.paymentStatus, ['pending', 'paid', 'refunded'], 'Payment status');
  await db.update(formSubmissions).set({ paymentStatus, updatedAt: now() }).where(eq(formSubmissions.id, row.id));
  audit(req, 'applications.payment', 'submission', row.id, paymentStatus);
  if (paymentStatus === 'paid' && row.paymentStatus !== 'paid' && row.applicantEmail) {
    const form = (await db.select().from(forms).where(eq(forms.id, row.formId)))[0];
    await sendMail({
      to: row.applicantEmail,
      subject: `Payment confirmed: ${form?.title || 'your form'}`,
      category: 'application',
      body: emailTemplate('Your payment is confirmed', [`We received your payment of ৳${row.amount}.`, `Your reference: <strong>${row.code}</strong>`]),
    });
  }
  res.json({ ok: true, paymentStatus });
}));

router.patch('/submissions/:recordId', requirePermission('applications.review'), wrap(async (req, res) => {
  const row = (await db.select().from(formSubmissions).where(eq(formSubmissions.id, req.params.recordId)))[0];
  if (!row) throw notFound('Application not found.');
  const status = oneOf(req.body.status, ['pending', 'under_review', 'shortlisted', 'approved', 'rejected'], 'Status');
  const note = text(req.body.note, { max: 2000 });
  await db.update(formSubmissions).set({
    status, reviewNote: note, reviewedBy: req.user.id, reviewedAt: now(), updatedAt: now(),
  }).where(eq(formSubmissions.id, row.id));

  const owner = (await db.select({ title: forms.title, category: forms.category }).from(forms).where(eq(forms.id, row.formId)))[0];
  const membership = owner?.category === 'membership';

  if (membership && status === 'approved' && !row.memberId) {
    // Approving a membership application is the only path to a member record.
    let answers = {};
    try { answers = JSON.parse(row.data || '{}') || {}; } catch { answers = {}; }
    const pick = (...keys) => {
      for (const key of keys) {
        const value = answers[key];
        if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 400);
      }
      return '';
    };
    // Form answers use labels ("General Member"); the member table uses keys.
    const categoryMap = {
      founder: 'founder', executive: 'executive', researcher: 'researcher',
      general: 'general', 'general member': 'general', member: 'general',
      volunteer: 'volunteer', collaborator: 'volunteer', alumni: 'alumni', advisor: 'advisor',
    };
    const category = categoryMap[String(answers.category || '').trim().toLowerCase()] || 'general';
    const photo = pick('photo', 'photo_url', 'photoUrl');
    const memberId = id();
    const memberNo = await createCode('RISY-M-', members, members.memberNo);
    await db.insert(members).values({
      id: memberId, memberNo, fullName: row.applicantName, publicEmail: row.applicantEmail,
      photoUrl: photo.startsWith('/') || photo.startsWith('http') ? photo.slice(0, 500) : '',
      phone: pick('phone', 'phone_number').slice(0, 40),
      institution: pick('institution', 'university', 'school'),
      skills: pick('skills'),
      researchInterests: pick('research_interests', 'researchInterests', 'interests'),
      bio: pick('bio', 'motivation').slice(0, 1000),
      joinedOn: new Date().toISOString().slice(0, 10), category, status: 'active',
      cardToken: randomToken(16),
    });
    await db.update(formSubmissions).set({ memberId }).where(eq(formSubmissions.id, row.id));
  }

  if (row.applicantEmail) {
    const what = membership ? 'application' : `response to "${owner?.title || 'our form'}"`;
    const messages = {
      under_review: `Your ${what} is under review.`,
      shortlisted: 'You are shortlisted. The team will contact you about the next step.',
      approved: membership ? 'Your application is approved. Welcome to RisyLab.' : `Your ${what} is approved.`,
      rejected: `Your ${what} was not accepted this time.`,
    };
    if (messages[status]) {
      await sendMail({
        to: row.applicantEmail,
        subject: `RisyLab application ${row.code}: ${status.replaceAll('_', ' ')}`,
        category: 'application',
        body: emailTemplate(`Application ${status.replaceAll('_', ' ')}`, [messages[status], note ? `Note from the team: ${note}` : '']),
      });
    }
  }
  audit(req, 'applications.review', 'submission', row.id, status);
  res.json({ ok: true, status });
}));

/* ------------------------------------------------------------------ *
 * Registrations, contact, newsletter, outbox
 * ------------------------------------------------------------------ */

router.get('/registrations', wrap(async (req, res) => {
  const kind = req.query.kind === 'event' ? 'event' : 'webinar';
  const table = kind === 'event' ? eventRegistrations : webinarRegistrations;
  if (!can(req.user, kind === 'event' ? 'events.registrations' : 'webinars.registrations')) {
    return res.status(403).json({ error: 'You do not have permission for this action.' });
  }
  const rows = await db.select().from(table).orderBy(desc(table.createdAt)).limit(500);
  const titles = kind === 'event'
    ? Object.fromEntries((await db.select({ id: events.id, title: events.title }).from(events)).map((row) => [row.id, row.title]))
    : Object.fromEntries((await db.select({ id: webinars.id, title: webinars.title }).from(webinars)).map((row) => [row.id, row.title]));
  res.json({
    kind,
    data: rows.map((row) => ({ ...row, eventTitle: titles[kind === 'event' ? row.eventId : row.webinarId] || '' })),
  });
}));

router.patch('/registrations/:kind/bulk', wrap(async (req, res) => {
  const kind = req.params.kind === 'event' ? 'event' : 'webinar';
  if (!can(req.user, kind === 'event' ? 'events.attendance' : 'webinars.attendance')) {
    return res.status(403).json({ error: 'You do not have permission for this action.' });
  }
  const status = oneOf(req.body.status, ['registered', 'attended'], 'Status');
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(String).filter(Boolean) : [];
  if (!ids.length) throw bad('Select at least one registration.');
  const table = kind === 'event' ? eventRegistrations : webinarRegistrations;
  const column = kind === 'event' ? 'checkedInAt' : 'attendedAt';
  await db.update(table).set({ status, [column]: status === 'attended' ? now() : null }).where(inArray(table.id, ids));
  audit(req, 'registration.bulk', kind, ids.length, status);
  res.json({ ok: true, updated: ids.length });
}));

router.patch('/registrations/:kind/:recordId', wrap(async (req, res) => {
  const kind = req.params.kind === 'event' ? 'event' : 'webinar';
  if (!can(req.user, kind === 'event' ? 'events.attendance' : 'webinars.attendance')) {
    return res.status(403).json({ error: 'You do not have permission for this action.' });
  }
  const status = oneOf(req.body.status, ['registered', 'waitlisted', 'cancelled', 'attended', 'no_show'], 'Status');
  const table = kind === 'event' ? eventRegistrations : webinarRegistrations;
  const column = kind === 'event' ? 'checkedInAt' : 'attendedAt';
  const row = (await db.select().from(table).where(eq(table.id, req.params.recordId)))[0];
  if (!row) throw notFound('Registration not found.');
  const update = { status, [column]: status === 'attended' ? now() : null };
  let newPaymentStatus = null;
  if (kind === 'webinar' && req.body.paymentStatus) {
    newPaymentStatus = oneOf(req.body.paymentStatus, ['free', 'pending', 'paid', 'refunded'], 'Payment status');
    update.paymentStatus = newPaymentStatus;
  }
  await db.update(table).set(update).where(eq(table.id, row.id));
  audit(req, 'registration.update', kind, row.id, [status, newPaymentStatus].filter(Boolean).join(' '));

  // When a paid registration is confirmed, email the attendee.
  if (kind === 'webinar' && newPaymentStatus === 'paid' && row.paymentStatus !== 'paid' && row.email) {
    const webinar = (await db.select().from(webinars).where(eq(webinars.id, row.webinarId)))[0];
    await sendMail({
      to: row.email,
      subject: `Payment confirmed: ${webinar?.title || 'your webinar'}`,
      category: 'webinar_payment',
      body: emailTemplate('Your payment is confirmed', [
        `Hello ${row.name},`,
        `We received your payment of ৳${row.amount} for "${webinar?.title || 'the webinar'}".`,
        `Your seat is confirmed.`,
        `Start: ${webinar?.startsAt || ''} ${webinar?.timezone || ''}.`,
        webinar?.meetingUrl ? `Join link: <a href="${webinar.meetingUrl}">${webinar.meetingUrl}</a>` : 'The join link will be sent before the session.',
        `Your registration reference: ${row.token}`,
      ], { label: 'View the webinar page', url: publicUrl(`/webinars/${webinar?.slug || ''}`) }),
    });
  }
  res.json({ ok: true });
}));

/* ------------------------------ form fields --------------------------- */

const FIELD_TYPES = ['text', 'email', 'phone', 'number', 'date', 'textarea', 'select', 'radio', 'checkbox', 'consent', 'photo', 'rating', 'time', 'scale', 'heading'];

const fieldName = (label, taken) => {
  const base = String(label || 'field').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'field';
  let name = base;
  let n = 2;
  while (taken.includes(name)) { name = `${base}_${n}`; n += 1; }
  return name;
};

const readField = (body, taken, existing) => {
  const label = text(body.label, { max: 160, field: 'Label', required: true });
  const type = oneOf(body.type, FIELD_TYPES, 'Field type');
  const options = Array.isArray(body.options)
    ? body.options.map((option) => clean(option)).filter(Boolean).slice(0, 30)
    : toList(body.options);
  if (CHOICE_TYPES.includes(type) && options.length === 0) {
    throw bad('Add at least one choice for this field.');
  }
  const conditional = (body.conditional && typeof body.conditional === 'object' && !Array.isArray(body.conditional))
    ? { field: String(body.conditional.field || '').trim(), equals: String(body.conditional.equals ?? '') }
    : {};
  return {
    label,
    type,
    name: existing?.name || fieldName(label, taken),
    section: text(body.section, { max: 80 }) || 'Details',
    placeholder: text(body.placeholder, { max: 160 }),
    help: text(body.help, { max: 300 }),
    required: type === 'heading' ? 0 : bool(body.required),
    options: JSON.stringify(options),
    ...(body.validation !== undefined ? { validation: JSON.stringify(readRules(type, body.validation)) } : {}),
    conditional: JSON.stringify(conditional.field ? conditional : {}),
    sortOrder: int(body.sortOrder, { min: 0, max: 999, fallback: 0 }),
  };
};

const findForm = async (formId) => {
  const form = (await db.select().from(forms).where(eq(forms.id, formId)))[0];
  if (!form) throw notFound('Form not found.');
  return form;
};

router.get('/forms/:formId/fields', requirePermission('forms.read'), wrap(async (req, res) => {
  const form = await findForm(req.params.formId);
  const rows = (await db.select().from(formFields).where(eq(formFields.formId, form.id)).orderBy(asc(formFields.sortOrder)));
  res.json({
    data: rows.map(jsonFields),
    form: { id: form.id, title: form.title, description: form.description || '', slug: form.slug, publish: !!form.publish, theme: form.theme, fee: form.fee, deadline: form.deadline, maxSubmissions: form.maxSubmissions, onePerEmail: !!form.onePerEmail, confirmationMessage: form.confirmationMessage },
    accounts: (await paymentAccounts()).numbers,
  });
}));

const formAnswers = async (formId) => {
  const form = await findForm(formId);
  const fields = (await db.select().from(formFields).where(eq(formFields.formId, form.id)).orderBy(asc(formFields.sortOrder)));
  const rows = (await db.select().from(formSubmissions).where(eq(formSubmissions.formId, form.id)).orderBy(desc(formSubmissions.createdAt)).limit(5000));
  return { form, fields, rows };
};

router.get('/forms/:formId/summary', requirePermission('applications.read'), wrap(async (req, res) => {
  const { fields, rows } = await formAnswers(req.params.formId);
  res.json({ total: rows.length, data: summarise(fields, rows) });
}));

router.get('/forms/:formId/export', requirePermission('applications.read'), wrap(async (req, res) => {
  const { form, fields, rows } = await formAnswers(req.params.formId);
  audit(req, 'applications.export', 'form', form.id, String(rows.length));
  sendCsv(res, `${form.slug}-responses.csv`, csv(rows, [
    { label: 'Code', key: 'code' }, { label: 'Received', key: 'createdAt' }, { label: 'Status', key: 'status' },
    ...csvColumns(fields),
    { label: 'Payment', key: 'paymentStatus' }, { label: 'Amount', key: 'amount' }, { label: 'Method', key: 'paymentMethod' },
    { label: 'Paid from', key: 'paymentSender' }, { label: 'TrxID', key: 'paymentRef' },
  ]));
}));

router.get('/forms/:formId/qr', requirePermission('forms.read'), wrap(async (req, res) => {
  const form = await findForm(req.params.formId);
  const url = publicUrl(`/forms/${form.slug}`);
  res.json({ url, image: await qrDataUrl(url, 640) });
}));

router.post('/forms/:formId/fields', requirePermission('forms.write'), wrap(async (req, res) => {
  const form = await findForm(req.params.formId);
  const taken = (await db.select({ name: formFields.name }).from(formFields).where(eq(formFields.formId, form.id))).map((row) => row.name);
  const values = readField(req.body, taken);
  const last = (await db.select({ n: sql`coalesce(max(${formFields.sortOrder}), 0)` }).from(formFields).where(eq(formFields.formId, form.id)))[0].n;
  const row = { id: id(), formId: form.id, ...values, sortOrder: values.sortOrder || last + 1 };
  await db.insert(formFields).values(row);
  audit(req, 'form.field.create', 'form', form.id, values.label);
  res.status(201).json({ data: row });
}));

router.patch('/forms/:formId/fields/:fieldId', requirePermission('forms.write'), wrap(async (req, res) => {
  const form = await findForm(req.params.formId);
  const row = (await db.select().from(formFields).where(and(eq(formFields.id, req.params.fieldId), eq(formFields.formId, form.id))))[0];
  if (!row) throw notFound('Field not found.');
  const values = readField(req.body, [], row);
  // Keep the current position unless the caller sends a new one.
  if (req.body.sortOrder === undefined) values.sortOrder = row.sortOrder;
  await db.update(formFields).set(values).where(eq(formFields.id, row.id));
  audit(req, 'form.field.update', 'form', form.id, values.label);
  res.json({ data: { ...row, ...values } });
}));

router.delete('/forms/:formId/fields/:fieldId', requirePermission('forms.write'), wrap(async (req, res) => {
  const form = await findForm(req.params.formId);
  const row = (await db.select().from(formFields).where(and(eq(formFields.id, req.params.fieldId), eq(formFields.formId, form.id))))[0];
  if (!row) throw notFound('Field not found.');
  await db.delete(formFields).where(eq(formFields.id, row.id));
  audit(req, 'form.field.delete', 'form', form.id, row.label);
  res.json({ ok: true });
}));

router.post('/forms/:formId/fields/reorder', requirePermission('forms.write'), wrap(async (req, res) => {
  const form = await findForm(req.params.formId);
  const order = Array.isArray(req.body.order) ? req.body.order.map(String) : [];
  for (const [index, fieldId] of order.entries()) {
    await db.update(formFields).set({ sortOrder: index + 1 })
      .where(and(eq(formFields.id, fieldId), eq(formFields.formId, form.id)));
  }
  audit(req, 'form.field.reorder', 'form', form.id, String(order.length));
  res.json({ ok: true });
}));

router.get('/contacts', requirePermission('contact.read'), wrap(async (req, res) => {
  const rows = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(300);
  res.json({ data: rows });
}));

router.patch('/contacts/:recordId', requirePermission('contact.read'), wrap(async (req, res) => {
  const status = oneOf(req.body.status, ['new', 'read', 'replied', 'archived'], 'Status');
  await db.update(contactMessages).set({ status }).where(eq(contactMessages.id, req.params.recordId));
  audit(req, 'contact.status', 'contact', req.params.recordId, status);
  res.json({ ok: true });
}));

router.get('/newsletter', requirePermission('newsletter.read'), wrap(async (_req, res) => {
  const rows = await db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt)).limit(500);
  res.json({ data: rows });
}));

router.get('/automation', requirePermission('email.send'), wrap(async (_req, res) => {
  res.json({ data: automationStatus() });
}));

router.post('/automation/run', requirePermission('email.send'), wrap(async (req, res) => {
  const result = await runAutomation();
  audit(req, 'automation.run', 'system', null, 'manual');
  res.json({ data: result });
}));

router.post('/outbox/test', requirePermission('email.send'), wrap(async (req, res) => {
  const status = mailerStatus();
  const to = email(req.body.to || req.user.email);
  const result = await sendMail({
    to,
    subject: 'RisyLab test email',
    category: 'test',
    body: emailTemplate('Test email', [
      'This message came from the RisyLab admin panel.',
      `Provider: ${status.provider}. Sender: ${status.from || '(not set)'}.`,
      'If you can read this, email delivery works.',
    ]),
  });
  audit(req, 'email.test', 'outbox', result.id, result.sent ? 'sent' : 'failed');
  res.json({ ok: true, sent: result.sent, provider: status.provider, reason: result.reason || '' });
}));

router.get('/outbox', requirePermission('email.send'), wrap(async (_req, res) => {
  const rows = await db.select().from(emailOutbox).orderBy(desc(emailOutbox.createdAt)).limit(200);
  res.json({ data: rows, stats: await outboxStats() });
}));

router.post('/outbox/retry-failed', requirePermission('email.send'), wrap(async (req, res) => {
  const result = await retryFailedEmails();
  audit(req, 'email.retry_failed', 'outbox', '', `${result.sent}/${result.total}`);
  res.json({ ok: true, ...result, stats: await outboxStats() });
}));

/* ------------------------------------------------------------------ *
 * Certificates
 * ------------------------------------------------------------------ */

router.get('/certificates', requirePermission('certificates.read'), wrap(async (req, res) => {
  const term = clean(req.query.q);
  const where = term ? or(like(certificates.recipientName, `%${term}%`), like(certificates.certNo, `%${term}%`)) : undefined;
  const rows = await db.select().from(certificates).where(where).orderBy(desc(certificates.createdAt)).limit(300);
  const templates = await db.select().from(certificateTemplates);
  res.json({ data: rows, templates });
}));

router.post('/certificates', requirePermission('certificates.issue'), wrap(async (req, res) => {
  const recipientName = text(req.body.recipientName, { max: 160, field: 'Recipient name', required: true });
  const recipientEmail = text(req.body.recipientEmail, { max: 200 }).toLowerCase();
  if (recipientEmail && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(recipientEmail)) throw bad('Recipient email is not valid.');
  const type = oneOf(req.body.type || 'participation', ['participation', 'completion', 'appreciation', 'winner', 'speaker'], 'Type', 'participation');
  const title = text(req.body.title, { max: 300, field: 'Certificate title', required: true });
  const template = req.body.templateId
    ? (await db.select().from(certificateTemplates).where(eq(certificateTemplates.id, String(req.body.templateId))))[0]
    : (await db.select().from(certificateTemplates).where(eq(certificateTemplates.isDefault, true)))[0];

  const certNo = await createCode('RISY-CERT-', certificates, certificates.certNo);
  const record = {
    id: id(), certNo, token: randomToken(12), type, title, recipientName, recipientEmail,
    memberId: req.body.memberId || null, eventId: req.body.eventId || null, webinarId: req.body.webinarId || null,
    templateId: template?.id || null,
    issuedOn: isoDate(req.body.issuedOn, { field: 'Issue date' }) || new Date().toISOString().slice(0, 10),
    signatory: text(req.body.signatory, { max: 120 }) || template?.signatory || 'RisyLab',
    signatoryTitle: text(req.body.signatoryTitle, { max: 120 }) || template?.signatoryTitle || 'Authorised signatory',
    createdBy: req.user.id,
  };
  await db.insert(certificates).values(record);
  audit(req, 'certificate.issue', 'certificate', record.id, certNo);

  if (recipientEmail) {
    await sendMail({
      to: recipientEmail,
      subject: `Certificate ${certNo} from RisyLab`,
      category: 'certificate',
      body: emailTemplate('Your certificate is ready', [
        `Hello ${recipientName},`,
        `${title}`,
        `Certificate ID: ${certNo}`,
        'You can check it at any time with this ID.',
      ], { url: publicUrl(`/verify/certificate/${certNo}`), label: 'Verify certificate' }),
    });
  }
  res.status(201).json({ data: record });
}));

router.post('/certificates/:recordId/revoke', requirePermission('certificates.revoke'), wrap(async (req, res) => {
  const row = (await db.select().from(certificates).where(eq(certificates.id, req.params.recordId)))[0];
  if (!row) throw notFound('Certificate not found.');
  const reason = text(req.body.reason, { max: 500, field: 'Reason', required: true });
  await db.update(certificates).set({ status: 'revoked', revokedAt: now(), revokeReason: reason }).where(eq(certificates.id, row.id));
  audit(req, 'certificate.revoke', 'certificate', row.id, reason);
  res.json({ ok: true });
}));

router.get('/certificates/:recordId/pdf', requirePermission('certificates.read'), wrap(async (req, res) => {
  const row = (await db.select().from(certificates).where(eq(certificates.id, req.params.recordId)))[0];
  if (!row) throw notFound('Certificate not found.');
  if (row.status !== 'valid') throw conflict('This certificate is revoked. A PDF is not available.');
  res.download(await certificateFile(row), `${row.certNo}.pdf`);
}));

/* ------------------------------ event door ---------------------------- */

const findEvent = async (eventId) => {
  const event = (await db.select().from(events).where(eq(events.id, eventId)))[0];
  if (!event) throw notFound('Event not found.');
  return event;
};

router.get('/events/:eventId/attendance', requirePermission('events.attendance'), wrap(async (req, res) => {
  const event = await findEvent(req.params.eventId);
  const rows = await db.select().from(eventRegistrations).where(eq(eventRegistrations.eventId, event.id)).orderBy(asc(eventRegistrations.name));
  const issued = (await db.select({ email: certificates.recipientEmail }).from(certificates).where(eq(certificates.eventId, event.id))).map((row) => row.email);
  res.json({
    event: { id: event.id, title: event.title, certificateEnabled: !!event.certificateEnabled },
    data: rows.map((row) => ({ id: row.id, name: row.name, email: row.email, status: row.status, ticketCode: row.ticketCode, checkedInAt: row.checkedInAt, certificate: issued.includes(row.email) })),
  });
}));

router.post('/events/:eventId/checkin', requirePermission('events.attendance'), wrap(async (req, res) => {
  const event = await findEvent(req.params.eventId);
  // A scanner or a pasted link may carry more than the code itself.
  const code = String(req.body.code || '').toUpperCase().match(/RISY-TKT-[A-Z0-9]+/)?.[0];
  if (!code) throw bad('That is not a ticket code.');
  const row = (await db.select().from(eventRegistrations)
    .where(and(eq(eventRegistrations.eventId, event.id), eq(eventRegistrations.ticketCode, code))))[0];
  if (!row) throw notFound('No ticket with this code for this event.');
  if (row.checkedInAt) return res.json({ ok: true, already: true, name: row.name });
  if (row.status === 'cancelled') throw conflict(`${row.name}: this registration was cancelled.`);
  if (row.status === 'waitlisted' && !req.body.force) return res.json({ ok: false, waitlisted: true, name: row.name });
  await db.update(eventRegistrations).set({ status: 'attended', checkedInAt: now() }).where(eq(eventRegistrations.id, row.id));
  audit(req, 'registration.checkin', 'event', row.id, row.name);
  res.json({ ok: true, name: row.name });
}));

router.post('/events/:eventId/certificates', requirePermission('certificates.issue'), wrap(async (req, res) => {
  const event = await findEvent(req.params.eventId);
  if (!event.certificateEnabled) throw bad('Certificates are turned off for this event. Edit the event to turn them on.');
  const issued = await issueEventCertificates(event);
  audit(req, 'certificates.issue', 'event', event.id, String(issued));
  res.json({ ok: true, issued });
}));

/* ------------------------------------------------------------------ *
 * Staff accounts and permissions
 * ------------------------------------------------------------------ */

router.get('/staff', requirePermission('users.read'), wrap(async (_req, res) => {
  const rows = (await db.select({
    id: users.id, email: users.email, name: users.name, role: users.role, status: users.status,
    lastLoginAt: users.lastLoginAt, createdAt: users.createdAt,
  }).from(users).orderBy(asc(users.name)));
  res.json({ data: rows, permissions: PERMISSIONS, roleLabels: ROLE_LABELS });
}));

router.post('/staff', requirePermission('users.write'), wrap(async (req, res) => {
  const { hashPassword, passwordProblems } = await import('../lib/auth.js');
  const name = text(req.body.name, { max: 120, field: 'Name', required: true });
  const mail = email(req.body.email);
  const password = text(req.body.password, { max: 200, field: 'Password', required: true });
  const problems = passwordProblems(password);
  if (problems.length) throw bad(`Password needs ${problems.join(', ')}.`);
  if ((await db.select({ id: users.id }).from(users).where(eq(users.email, mail)))[0]) throw conflict('This email already has an account.');
  const record = {
    id: id(), email: mail, name,
    role: oneOf(req.body.role || 'editor', Object.keys(ROLE_LABELS), 'Role', 'editor'),
    passwordHash: hashPassword(password),
  };
  await db.insert(users).values(record);
  audit(req, 'staff.create', 'user', record.id, `${mail} ${record.role}`);
  res.status(201).json({ data: { id: record.id, email: mail, name, role: record.role } });
}));

router.patch('/staff/:recordId', requirePermission('users.write'), wrap(async (req, res) => {
  const row = (await db.select().from(users).where(eq(users.id, req.params.recordId)))[0];
  if (!row) throw notFound('Account not found.');
  const values = {};
  if (req.body.role !== undefined) values.role = oneOf(req.body.role, Object.keys(ROLE_LABELS), 'Role');
  if (req.body.status !== undefined) values.status = oneOf(req.body.status, ['active', 'suspended'], 'Status');
  if (row.id === req.user.id && values.status === 'suspended') throw bad('You cannot suspend your own account.');
  if (req.body.password !== undefined && String(req.body.password).length) {
    const { hashPassword, passwordProblems } = await import('../lib/auth.js');
    if (row.role === 'super_admin') throw bad('The super admin password comes from ADMIN_PASSWORD in .env.');
    const password = text(req.body.password, { max: 200, field: 'Password', required: true });
    const problems = passwordProblems(password);
    if (problems.length) throw bad(`Password needs ${problems.join(', ')}.`);
    values.passwordHash = hashPassword(password);
  }
  if (Object.keys(values).length) {
    values.updatedAt = now();
    values.tokenVersion = row.tokenVersion + 1;
    await db.update(users).set(values).where(eq(users.id, row.id));
  }
  audit(req, 'staff.update', 'user', row.id, JSON.stringify(values));
  res.json({ ok: true });
}));

router.put('/roles/:role', requirePermission('roles.manage'), wrap(async (req, res) => {
  const role = oneOf(req.params.role, Object.keys(ROLE_LABELS).filter((key) => key !== 'super_admin'), 'Role');
  const perms = Array.isArray(req.body.permissions) ? req.body.permissions : [];
  const unknown = perms.filter((permission) => !PERMISSIONS.includes(permission));
  if (unknown.length) throw bad(`Unknown permissions: ${unknown.join(', ')}`);
  await db.delete(schema.rolePermissions).where(eq(schema.rolePermissions.role, role));
  for (const permission of perms) {
    await db.insert(schema.rolePermissions).values({ role, permission });
  }
  clearPermissionCache();
  audit(req, 'roles.update', 'role', role, perms.join(','));
  res.json({ ok: true, role, permissions: perms });
}));

/* ------------------------------------------------------------------ *
 * Settings and audit log
 * ------------------------------------------------------------------ */

router.get('/settings', requirePermission('settings.read'), wrap(async (_req, res) => {
  const rows = await db.select().from(settings);
  const data = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  res.json({ data });
}));

router.put('/settings', requirePermission('settings.write'), wrap(async (req, res) => {
  const allowed = ['site_name', 'site_tagline', 'tagline', 'site_description', 'about_text', 'mission_text', 'vision_text', 'contact_email', 'contact_phone', 'whatsapp', 'address', 'founded_year', 'facebook', 'youtube', 'instagram', 'linkedin', 'facebook_url', 'youtube_url', 'instagram_url', 'linkedin_url', 'maintenance_mode', 'join_photo_url', 'join_photo_credit', 'registration_fields', 'payment_bkash', 'payment_nagad', 'payment_note'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = text(req.body[key], { max: 5000, field: key });
  }
  for (const [key, value] of Object.entries(updates)) await setSetting(key, value);
  audit(req, 'settings.update', 'settings', '', Object.keys(updates).join(','));
  res.json({ ok: true, data: updates });
}));

router.get('/audit', requirePermission('audit.read'), wrap(async (_req, res) => {
  const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(300);
  res.json({ data: rows });
}));

/* ------------------------------------------------------------------ *
 * Media upload
 * ------------------------------------------------------------------ */

router.post('/media', (req, res, next) => {
  if (!can(req.user, 'media.write')) return res.status(403).json({ error: 'You do not have permission for this action.' });
  mediaUpload.single('file')(req, res, next);
}, wrap(async (req, res) => {
  if (!req.file) throw bad('Choose an image file.');

  // Cloudinary when configured, otherwise a local file under /media.
  if (cloudinaryConfigured()) {
    const uploaded = await uploadToCloudinary(req.file);
    if (uploaded) {
      if (existsSync(req.file.path)) unlinkSync(req.file.path);
      const recordId = id();
      await db.insert(media).values({
        id: recordId, storedName: uploaded.url, originalName: req.file.originalname, mime: req.file.mimetype,
        size: uploaded.bytes || req.file.size, folder: 'cloudinary', uploadedBy: req.user.id,
      });
      audit(req, 'media.upload.cloudinary', 'media', recordId, uploaded.publicId);
      return res.status(201).json({
        data: { id: recordId, url: uploaded.url, publicId: uploaded.publicId, provider: 'cloudinary', name: req.file.originalname, size: uploaded.bytes || req.file.size, mime: req.file.mimetype },
      });
    }
  }

  const dir = join(STORAGE_DIR, 'public', 'media');
  mkdirSync(dir, { recursive: true });
  const storedName = req.file.filename;
  renameSync(req.file.path, join(dir, storedName));
  const url = `/media/media/${storedName}`;
  const recordId = id();
  await db.insert(media).values({
    id: recordId, storedName, originalName: req.file.originalname, mime: req.file.mimetype,
    size: req.file.size, folder: 'media', uploadedBy: req.user.id,
  });
  audit(req, 'media.upload', 'media', recordId, url);
  res.status(201).json({ data: { id: recordId, url, provider: 'local', name: req.file.originalname, size: req.file.size, mime: req.file.mimetype } });
}));

router.get('/media', requirePermission('media.read'), wrap(async (_req, res) => {
  const rows = await db.select().from(media).orderBy(desc(media.createdAt)).limit(200);
  res.json({
    provider: cloudinaryConfigured() ? 'cloudinary' : 'local',
    data: rows.map((row) => ({
      ...row,
      url: row.folder === 'cloudinary' ? row.storedName : `/media/${row.folder}/${row.storedName}`,
    })),
  });
}));

router.delete('/media/:recordId', requirePermission('media.write'), wrap(async (req, res) => {
  const row = (await db.select().from(media).where(eq(media.id, req.params.recordId)))[0];
  if (!row) throw notFound('File not found.');
  const path = join(STORAGE_DIR, 'public', row.folder, row.storedName);
  if (row.folder === 'cloudinary') {
    // storedName is the Cloudinary secure URL. Remove the remote file too.
    await destroyFromCloudinary(cloudinaryPublicId(row.storedName)).catch(() => false);
  } else if (existsSync(path)) {
    unlinkSync(path);
  }
  await db.delete(media).where(eq(media.id, row.id));
  audit(req, 'media.delete', 'media', row.id, row.storedName);
  res.json({ ok: true });
}));

router.get('/health/deep', wrap(async (req, res) => {
  res.json({
    ok: true,
    user: { id: req.user.id, role: req.user.role },
    tables: Object.keys(schema).length,
    mail: await outboxStats(),
  });
}));

router.get('/notifications', requirePermission('dashboard.read'), wrap(async (req, res) => {
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, req.user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(50)
    ;
  const unread = rows.filter((row) => !row.readAt).length;
  res.json({ data: rows, unread });
}));

router.patch('/notifications/:notificationId/read', requirePermission('dashboard.read'), wrap(async (req, res) => {
  await db.update(notifications).set({ readAt: new Date().toISOString() }).where(and(eq(notifications.id, req.params.notificationId), eq(notifications.userId, req.user.id)));
  res.json({ ok: true });
}));

router.post('/notifications/read-all', requirePermission('dashboard.read'), wrap(async (req, res) => {
  await db.update(notifications).set({ readAt: new Date().toISOString() }).where(and(eq(notifications.userId, req.user.id), sql`${notifications.readAt} IS NULL`));
  res.json({ ok: true });
}));

export default router;
