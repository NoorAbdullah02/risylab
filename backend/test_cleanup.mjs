// The one-time revoke of repeat certificates. It writes rows directly, so it
// only ever runs against a database on this machine (CI).
import 'dotenv/config';

const host = new URL(process.env.DATABASE_URL || 'postgres://unset').hostname;
if (!['localhost', '127.0.0.1'].includes(host)) {
  console.error('test_cleanup: refusing to run against a database that is not local');
  process.exit(1);
}

const { db, schema, id } = await import('./db/index.js');
const { runAutomation } = await import('./lib/automation.js');
const { eq } = await import('drizzle-orm');
const { certificates, settings, webinars } = schema;

const stamp = Date.now();
const webinar = (await db.select().from(webinars))[0];
const mail = `cleanup${stamp}@example.com`;
const row = (n, createdBy = null) => ({
  id: id(), certNo: `TEST-${stamp}-${n}`, token: `test-${stamp}-${n}`, type: 'participation', title: 'Cleanup test',
  recipientName: 'Cleanup Tester', recipientEmail: mail, webinarId: webinar.id, createdBy,
  createdAt: `2026-01-0${n} 00:00:00`,
});
const user = (await db.select().from(schema.users))[0];
await db.insert(certificates).values([row(1), row(2), row(3), row(4, user.id)]);
await db.delete(settings).where(eq(settings.key, 'cleanup_repeat_certificates'));

const first = await runAutomation({ reminders: false });
const state = Object.fromEntries((await db.select().from(certificates).where(eq(certificates.recipientEmail, mail)))
  .map((item) => [item.certNo.split('-').pop(), item.status]));
const second = await runAutomation({ reminders: false });
await db.delete(certificates).where(eq(certificates.recipientEmail, mail));

const expected = { 1: 'valid', 2: 'revoked', 3: 'revoked', 4: 'valid' };
if (first.error || JSON.stringify(state) !== JSON.stringify(expected) || second.revokedRepeats) {
  console.error('FAILED', first, state, second);
  process.exit(1);
}
console.log('OK repeat certificates revoked, first and hand-made ones kept');
process.exit(0);
