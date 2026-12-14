import { count as sqlCount, eq, ne } from 'drizzle-orm';
import { db, schema, id } from '../db/index.js';

const { notifications, users } = schema;

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const bad = (message, details) => new HttpError(400, message, details);
export const forbidden = (message = 'You do not have permission for this action.') => new HttpError(403, message);
export const notFound = (message = 'Not found.') => new HttpError(404, message);
export const conflict = (message) => new HttpError(409, message);

export function wrap(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function text(value, { max = 5000, field = 'Value', required = false } = {}) {
  const out = typeof value === 'string' ? value.trim() : value === null || value === undefined ? '' : String(value).trim();
  if (required && !out) throw bad(`${field} is required.`);
  if (out.length > max) throw bad(`${field} must be ${max} characters or fewer.`);
  return out;
}

export function bool(value) {
  return value === true || value === 1 || value === '1' || value === 'true' || value === 'on';
}

export function int(value, { min = 0, max = Number.MAX_SAFE_INTEGER, fallback = 0 } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

export function email(value, { required = true, field = 'Email' } = {}) {
  const out = text(value, { max: 200, field });
  if (!out) {
    if (required) throw bad(`${field} is required.`);
    return '';
  }
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(out)) throw bad(`${field} is not valid.`);
  return out.toLowerCase();
}

export function isoDate(value, { required = false, field = 'Date' } = {}) {
  const out = text(value, { max: 40, field });
  if (!out) {
    if (required) throw bad(`${field} is required.`);
    return null;
  }
  const parsed = new Date(out);
  if (Number.isNaN(parsed.getTime())) throw bad(`${field} is not a valid date.`);
  return parsed.toISOString().slice(0, 10);
}

/** Accepts "2027-02-06T20:00" or an ISO string; stores UTC "YYYY-MM-DD HH:MM:SS". */
export function dateTime(value, { required = false, field = 'Date and time' } = {}) {
  const out = text(value, { max: 40, field });
  if (!out) {
    if (required) throw bad(`${field} is required.`);
    return null;
  }
  const hasZone = /Z|[+-]\d{2}:?\d{2}$/.test(out);
  const parsed = new Date(hasZone ? out : `${out.replace(' ', 'T')}Z`);
  if (Number.isNaN(parsed.getTime())) throw bad(`${field} is not a valid date and time.`);
  return parsed.toISOString().slice(0, 19).replace('T', ' ');
}

export function oneOf(value, allowed, field = 'Value', fallback) {
  if (fallback !== undefined && (value === undefined || value === null || value === '')) return fallback;
  if (!allowed.includes(value)) throw bad(`${field} must be one of: ${allowed.join(', ')}.`);
  return value;
}

export function list(value, { max = 2000 } = {}) {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean).slice(0, 50);
  return String(value || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 50)
    .map((v) => v.slice(0, max));
}

export function pagination(req, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(1, int(req.query.page, { min: 1, fallback: 1 }));
  const limit = int(req.query.limit, { min: 1, max: maxLimit, fallback: defaultLimit });
  return { page, limit, offset: (page - 1) * limit };
}

export function paged(res, rows, total, page, limit) {
  res.json({ data: rows, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
}

export function csv(rows, columns) {
  const escape = (value) => {
    let out = value === null || value === undefined ? '' : String(value);
    // Formula characters are neutralised so spreadsheets do not execute them.
    if (/^[=+\-@\t\r]/.test(out)) out = `'${out}`;
    return `"${out.replace(/"/g, '""')}"`;
  };
  const head = columns.map((c) => escape(c.label)).join(',');
  const body = rows.map((row) => columns.map((c) => escape(typeof c.value === 'function' ? c.value(row) : row[c.key])).join(','));
  return `\uFEFF${[head, ...body].join('\r\n')}`;
}

export function sendCsv(res, filename, content) {
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(content);
}

export async function ensureUnique(table, column, value, ignoreId = '') {
  const where = ignoreId ? eq(column, value) : eq(column, value);
  const found = (await db.select({ id: table.id }).from(table).where(where))[0];
  if (found && found.id !== ignoreId) throw conflict('A record with this value already exists.');
}

export function pick(source, keys) {
  const out = {};
  for (const key of keys) if (source[key] !== undefined) out[key] = source[key];
  return out;
}

export function jsonFields(row) {
  if (!row) return row;
  const out = { ...row };
  for (const key of ['options', 'validation', 'conditional', 'data', 'gallery']) {
    if (typeof out[key] === 'string') {
      try {
        out[key] = JSON.parse(out[key]);
      } catch {
        out[key] = key === 'data' ? {} : [];
      }
    }
  }
  return out;
}

export async function countRows(table, where) {
  let query = db.select({ n: sqlCount() }).from(table);
  if (where) query = query.where(where);
  const rows = await query;
  return rows[0].n;
}

export async function notify(userId, title, body, link = '', type = 'info') {
  if (!userId) return;
  await db.insert(notifications).values({ id: id(), userId, type, title, body, link });
}

export async function notificationsForStaff(title, body, link = '', type = 'info') {
  const staff = await db
    .select({ id: users.id })
    .from(users)
    .where(ne(users.role, 'member'))
    ;
  for (const user of staff) notify(user.id, title, body, link, type);
}
