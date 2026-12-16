import 'dotenv/config';
import process from 'node:process';
import crypto from 'node:crypto';

const BASE = process.env.API_URL || 'http://127.0.0.1:8787';

async function main() {
  const { Pool } = await import('pg');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  // Login as admin.
  const loginRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@gmail.com', password: 'admin123' }),
  });
  const login = await loginRes.json();
  if (!login.token) throw new Error(`admin login failed: ${loginRes.status}`);
  const H = { Authorization: `Bearer ${login.token}`, 'Content-Type': 'application/json' };

  // Insert a failed outbox row directly.
  const id = crypto.randomUUID();
  const toEmail = `retry-test-${Date.now()}@example.com`;
  await pool.query(
    `INSERT INTO email_outbox (id, to_email, subject, body, category, status, error, attempts)
     VALUES ($1,$2,$3,$4,'transactional','failed','test failure',1)`,
    [id, toEmail, 'Retry test subject', '<p>retry test body</p>']
  );

  try {
    // Bulk resend endpoint should retry it.
    const r = await fetch(`${BASE}/api/admin/outbox/retry-failed`, { method: 'POST', headers: H });
    const d = await r.json();
    if (!r.ok) throw new Error(`retry-failed failed: ${r.status} ${JSON.stringify(d).slice(0, 120)}`);
    if (d.total < 1) throw new Error('retry-failed total should be >= 1');
    if (d.failed !== 0) throw new Error(`retry-failed should not fail rows, got ${d.failed}`);
    console.log('OK bulk resend endpoint retried failed messages');

    // Verify the row is no longer failed (sent when a provider exists, skipped otherwise).
    const res = await pool.query('SELECT status FROM email_outbox WHERE id=$1', [id]);
    const st = res.rows[0]?.status;
    if (st !== 'sent' && st !== 'skipped') throw new Error(`row status expected sent/skipped, got ${st}`);
    console.log('OK retried row marked sent');
  } finally {
    await pool.query('DELETE FROM email_outbox WHERE id=$1', [id]);
    await pool.end();
  }

  console.log('outbox retry tests passed');
}

main().catch((e) => { console.error('outbox retry test failed:', e.message); process.exit(1); });
