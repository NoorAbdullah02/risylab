import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { count, eq } from 'drizzle-orm';
import { db, schema, ROOT, STORAGE_DIR, id, setSetting } from './db/index.js';
import { hashPassword, verifyPassword } from './lib/auth.js';

const { users } = schema;

export async function ensureSuperAdmin() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@risylab.org').trim().toLowerCase();
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const existing = (await db.select().from(users).where(eq(users.role, 'super_admin')))[0];

  if (!existing) {
    const password = envPassword || `Risy-${randomBytes(6).toString('base64url')}`;
    await db.insert(users).values({
      id: 'u-super-admin',
      email: adminEmail,
      passwordHash: hashPassword(password),
      name: 'RisyLab Administrator',
      role: 'super_admin',
      status: 'active',
    });
    if (!envPassword) {
      const path = join(ROOT, 'data', 'admin-credentials.txt');
      try { writeFileSync(path, `email: ${adminEmail}\npassword: ${password}\ncreated: ${new Date().toISOString()}\nChange this password after first sign-in.\n`, { mode: 0o600 }); } catch { /* ignore */ }
    }
    return { created: true, updated: false, generatedPassword: !envPassword };
  }

  const patch = {};
  if (existing.email !== adminEmail) patch.email = adminEmail;
  if (envPassword && !verifyPassword(envPassword, existing.passwordHash)) {
    patch.passwordHash = hashPassword(envPassword);
    patch.tokenVersion = Number(existing.tokenVersion || 0) + 1;
  }
  if (existing.role !== 'super_admin') patch.role = 'super_admin';
  if (existing.status !== 'active') patch.status = 'active';
  const changed = Object.keys(patch).length > 0;
  if (changed) await db.update(users).set({ ...patch, updatedAt: new Date().toISOString() }).where(eq(users.id, existing.id));
  return { created: false, updated: changed, generatedPassword: false };
}

export async function ensureStaffAccounts() {
  return { total: 0, created: 0, updated: 0 };
}

export async function seed() {
  const { members } = schema;
  const sqlitePath = join(ROOT, 'data', 'risy.db');
  const existing = (await db.select({ n: count() }).from(members))[0].n;
  if (existing > 0 || !existsSync(sqlitePath)) {
    return { skipped: true, images: 0 };
  }
  const { main } = await import('./migrate_sqlite_pg.js');
  await main();
  return { skipped: false, images: 0 };
}
