import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { and, desc, eq, like, ne } from 'drizzle-orm';
import { db, schema, DATA_DIR, id, now } from '../db/index.js';

const { users, rolePermissions, auditLogs } = schema;

/* ------------------------------------------------------------------ *
 * Permissions
 * ------------------------------------------------------------------ */

export const PERMISSIONS = [
  'dashboard.read', 'analytics.read', 'analytics.export',
  'members.read', 'members.write', 'members.card', 'membership.approve',
  'applications.read', 'applications.review',
  'webinars.read', 'webinars.write', 'webinars.registrations', 'webinars.attendance',
  'events.read', 'events.write', 'events.registrations', 'events.attendance',
  'agents.read', 'agents.write',
  'projects.read', 'projects.write', 'publications.read', 'publications.write',
  'posts.read', 'posts.write', 'resources.read', 'resources.write',
  'media.read', 'media.write', 'gallery.write', 'speakers.write', 'teams.write',
  'certificates.read', 'certificates.issue', 'certificates.revoke',
  'forms.read', 'forms.write', 'forms.responses',
  'newsletter.read', 'newsletter.send', 'email.send', 'contact.read',
  'users.read', 'users.write', 'roles.manage', 'settings.read', 'settings.write',
  'audit.read', 'seo.write', 'portal.self',
];

export const ROLE_PERMISSIONS = {
  super_admin: ['*'],
  admin: [
    'dashboard.read', 'analytics.read', 'analytics.export',
    'members.read', 'members.write', 'members.card', 'membership.approve',
    'applications.read', 'applications.review',
    'webinars.read', 'webinars.write', 'webinars.registrations', 'webinars.attendance',
    'events.read', 'events.write', 'events.registrations', 'events.attendance',
    'agents.read', 'agents.write',
    'projects.read', 'projects.write', 'publications.read', 'publications.write',
    'posts.read', 'posts.write', 'resources.read', 'resources.write',
    'media.read', 'media.write', 'gallery.write', 'speakers.write', 'teams.write',
    'certificates.read', 'certificates.issue', 'certificates.revoke',
    'forms.read', 'forms.write', 'forms.responses',
    'newsletter.read', 'newsletter.send', 'email.send', 'contact.read',
    'users.read', 'settings.read', 'seo.write', 'audit.read',
  ],
  editor: [
    'dashboard.read', 'posts.read', 'posts.write', 'resources.read', 'resources.write',
    'media.read', 'media.write', 'gallery.write', 'seo.write', 'analytics.read',
  ],
  moderator: [
    'dashboard.read', 'applications.read', 'applications.review', 'members.read',
    'webinars.read', 'webinars.registrations', 'webinars.attendance',
    'events.read', 'events.registrations', 'events.attendance', 'forms.read', 'forms.responses',
    'contact.read',
  ],
  researcher: [
    'dashboard.read', 'projects.read', 'projects.write', 'publications.read',
    'publications.write', 'members.read', 'analytics.read',
  ],
  member: ['portal.self'],
};

export const ROLE_LABELS = {
  super_admin: 'Super admin',
  admin: 'Admin',
  editor: 'Editor',
  moderator: 'Moderator',
  researcher: 'Researcher',
  member: 'Member',
};

const permissionCache = new Map();

export async function permissionsFor(role) {
  if (role === 'super_admin') return PERMISSIONS.slice();
  if (permissionCache.has(role)) return permissionCache.get(role);
  const custom = (await db
    .select({ permission: rolePermissions.permission })
    .from(rolePermissions)
    .where(eq(rolePermissions.role, role)))
    .map((row) => row.permission);
  const list = custom.length ? custom : ROLE_PERMISSIONS[role] || [];
  permissionCache.set(role, list);
  return list;
}

export function clearPermissionCache() {
  permissionCache.clear();
}

export function can(user, permission) {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  const perms = Array.isArray(user.permissions) ? user.permissions : [];
  return perms.includes(permission);
}

export function canModule(user, module) {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  const perms = Array.isArray(user.permissions) ? user.permissions : [];
  return perms.some((p) => p.startsWith(`${module}.`));
}

export async function seedRolePermissions() {
  for (const [role, perms] of Object.entries(ROLE_PERMISSIONS)) {
    if (perms.includes('*')) continue;
    for (const permission of perms) {
      await db.insert(rolePermissions).values({ role, permission }).onConflictDoNothing();
    }
  }
  clearPermissionCache();
}

/* ------------------------------------------------------------------ *
 * Secrets
 * ------------------------------------------------------------------ */

function loadSecret(name, file) {
  if (process.env[name]) return process.env[name];
  mkdirSync(DATA_DIR, { recursive: true });
  const path = join(DATA_DIR, file);
  if (existsSync(path)) return readFileSync(path, 'utf8').trim();
  const value = randomBytes(48).toString('hex');
  writeFileSync(path, value, { mode: 0o600 });
  return value;
}

export const JWT_SECRET = loadSecret('JWT_SECRET', '.jwt-secret');
const SESSION_DAYS = Number(process.env.SESSION_DAYS || 7);

/* ------------------------------------------------------------------ *
 * Passwords and tokens
 * ------------------------------------------------------------------ */

export const hashPassword = (plain) => bcrypt.hashSync(plain, 12);
export const verifyPassword = (plain, hash) => bcrypt.compareSync(plain, hash);

export function passwordProblems(password) {
  const problems = [];
  if (!password || password.length < 10) problems.push('at least 10 characters');
  if (!/[a-z]/.test(password || '')) problems.push('a lowercase letter');
  if (!/[A-Z]/.test(password || '')) problems.push('an uppercase letter');
  if (!/[0-9]/.test(password || '')) problems.push('a number');
  return problems;
}

const JWT_ISSUER = 'risylab';
const JWT_AUDIENCE = 'risylab-app';

export function createSessionToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, v: user.tokenVersion }, JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: `${SESSION_DAYS}d`,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}

export function readSessionToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  } catch {
    return null;
  }
}

export const randomToken = (bytes = 24) => randomBytes(bytes).toString('base64url');

export function safeEqual(a = '', b = '') {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function ipHash(ip = '') {
  return createHmac('sha256', JWT_SECRET).update(String(ip)).digest('hex').slice(0, 32);
}

/* ------------------------------------------------------------------ *
 * Request middleware
 * ------------------------------------------------------------------ */

export async function loadUser(req) {
  const header = req.get('authorization') || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7) : null;
  const token = bearer || req.cookies?.risy_session;
  if (!token) return null;
  const payload = readSessionToken(token);
  if (!payload?.sub) return null;
  const user = (await db.select().from(users).where(eq(users.id, payload.sub)))[0];
  if (!user || user.status !== 'active') return null;
  if (Number(payload.v) !== Number(user.tokenVersion)) return null;
  return { ...user, permissions: await permissionsFor(user.role), viaCookie: !bearer };
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
  next();
}

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
    if (!can(req.user, permission)) return res.status(403).json({ error: 'You do not have permission for this action.' });
    next();
  };
}

export function requireStaff(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
  if (req.user.role === 'member') return res.status(403).json({ error: 'Staff access only.' });
  next();
}

/** CSRF double-submit check for cookie sessions. Bearer-token clients are exempt. */
export function csrfCheck(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  // Page-view logging is anonymous and harmless; a signed-in visitor must not lose views.
  if (req.path === '/api/track') return next();
  if (!req.user || !req.user.viaCookie) return next();
  const header = req.get('x-csrf-token') || '';
  const cookie = req.cookies?.risy_csrf || '';
  if (!cookie || !safeEqual(header, cookie)) {
    return res.status(403).json({ error: 'Security token expired. Reload the page and try again.' });
  }
  next();
}

export async function audit(req, action, entity = '', entityId = '', detail = '') {
  try {
    await db.insert(auditLogs).values({
      id: id(),
      userId: req.user?.id || null,
      actorEmail: req.user?.email || 'anonymous',
      action,
      entity,
      entityId: String(entityId || ''),
      detail: typeof detail === 'string' ? detail.slice(0, 1000) : JSON.stringify(detail).slice(0, 1000),
      ip: req.ip || '',
    });
  } catch (error) {
    console.error('[audit] failed', error.message);
  }
}

/* ------------------------------------------------------------------ *
 * Simple in-memory rate limiter (single server, fixed window)
 * ------------------------------------------------------------------ */

const buckets = new Map();

export function rateLimit({ windowMs = 60_000, max = 30, key = (req) => req.ip, message } = {}) {
  return (req, res, next) => {
    const bucketKey = `${req.path}:${key(req)}`;
    const nowMs = Date.now();
    const hits = (buckets.get(bucketKey) || []).filter((t) => nowMs - t < windowMs);
    if (hits.length >= max) {
      const retry = Math.ceil((windowMs - (nowMs - hits[0])) / 1000);
      res.set('Retry-After', String(retry));
      return res.status(429).json({ error: message || 'Too many requests. Try again shortly.' });
    }
    hits.push(nowMs);
    buckets.set(bucketKey, hits);
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (!v.some((t) => nowMs - t < windowMs)) buckets.delete(k);
    }
    next();
  };
}

/* ------------------------------------------------------------------ *
 * Unique business codes and slugs
 * ------------------------------------------------------------------ */

/** e.g. createCode('RISY-M-', members, members.memberNo) -> RISY-M-2026-0004 */
export async function createCode(prefix, table, column) {
  const year = new Date().getFullYear();
  const base = `${prefix}${year}-`;
  const rows = await db
    .select({ value: column })
    .from(table)
    .where(like(column, `${base}%`))
    .orderBy(desc(column))
    .limit(1);
  const row = rows[0];
  const last = row?.value ? Number(String(row.value).split('-').pop()) : 0;
  return `${base}${String((Number.isFinite(last) ? last : 0) + 1).padStart(4, '0')}`;
}

export function makeSlug(text, fallback = 'item') {
  const slug = String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return slug || `${fallback}-${randomUUID().slice(0, 6)}`;
}

export async function uniqueSlug(table, column, text, ignoreId = '') {
  const base = makeSlug(text);
  let slug = base;
  let n = 2;
  const exists = async (candidate) => {
    const where = ignoreId ? and(eq(column, candidate), ne(table.id, ignoreId)) : eq(column, candidate);
    const found = (await db.select({ slug: column }).from(table).where(where))[0];
    return !!found;
  };
  while (await exists(slug)) slug = `${base}-${n++}`;
  return slug;
}

export { now };
