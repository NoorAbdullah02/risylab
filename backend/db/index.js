import 'dotenv/config';

import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { eq } from 'drizzle-orm';
import { settings } from './schema.js';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import * as schema from './schema.js';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(here, '..', '..');
export const DATA_DIR = process.env.DATA_DIR || join(ROOT, 'data');
export const STORAGE_DIR = process.env.STORAGE_DIR || join(ROOT, 'storage');

mkdirSync(STORAGE_DIR, { recursive: true });
mkdirSync(join(STORAGE_DIR, 'public'), { recursive: true });
mkdirSync(join(STORAGE_DIR, 'private'), { recursive: true });

const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!DATABASE_URL) {
  console.error('DATABASE_URL (or POSTGRES_URL) is required for PostgreSQL.');
  process.exit(1);
}

const isLocalDb = /localhost|127\.0\.0\.1/.test(DATABASE_URL || '');
export const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: isLocalDb ? false : { rejectUnauthorized: false },
  max: 10,
});

export const db = drizzle(pool, { schema });
export { schema };

export * from './schema.js';

export async function migrateDatabase() {
  await migrate(db, { migrationsFolder: join(here, 'migrations') });
  await ensureTables();
}

async function ensureTables() {
  // Added after the first migration; safe to run on every start.
  await pool.query(`ALTER TABLE forms ADD COLUMN IF NOT EXISTS theme TEXT NOT NULL DEFAULT ''`);

  await pool.query(`ALTER TABLE forms ADD COLUMN IF NOT EXISTS fee INTEGER NOT NULL DEFAULT 0`);
  await pool.query(`ALTER TABLE form_submissions
    ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'free',
    ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS payment_sender TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS payment_ref TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS amount INTEGER NOT NULL DEFAULT 0`);

  // Create bkash_payments if not exists (idempotent).
  await pool.query(`CREATE TABLE IF NOT EXISTS bkash_payments (
    id TEXT PRIMARY KEY,
    payment_id TEXT NOT NULL UNIQUE,
    trx_id TEXT,
    amount TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'BDT',
    intent TEXT NOT NULL DEFAULT 'sale',
    merchant_invoice_number TEXT,
    status TEXT NOT NULL DEFAULT 'initiated',
    customer_msisdn TEXT,
    payer_reference TEXT,
    related_type TEXT,
    related_id TEXT,
    bkash_url TEXT,
    callback_status TEXT,
    error_message TEXT,
    raw TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT (now()),
    updated_at TIMESTAMP NOT NULL DEFAULT (now())
  )`);
}

export async function setSetting(key, value) {
  await db.insert(settings).values({ key, value: String(value) }).onConflictDoUpdate({ target: settings.key, set: { value: String(value) } });
}

export async function setting(key, fallback = '') {
  const row = (await db.select().from(settings).where(eq(settings.key, key)))[0];
  return row ? row.value : fallback;
}

export function json(value, fallback = null) {
  if (typeof value !== 'string') return value === undefined ? fallback : (value ?? fallback);
  try { return JSON.parse(value); } catch { return fallback; }
}

export function now() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

export function id() {
  return randomUUID();
}

// compat: some code references sqlite; provide a shim
export const sqlite = null;
export const dbPath = DATABASE_URL;
export const ROOT2 = ROOT;
