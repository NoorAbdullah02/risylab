import process from 'node:process';

const BASE = process.env.API_URL || 'http://127.0.0.1:8787';

async function main() {
  // Unauthorized access is rejected.
  const unauth = await fetch(`${BASE}/api/admin/dashboard`);
  if (unauth.status !== 401) throw new Error(`expected 401, got ${unauth.status}`);

  // Wrong password is rejected.
  const badLogin = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@gmail.com', password: 'wrong' }),
  });
  if (badLogin.status !== 401) throw new Error(`expected 401 for bad login, got ${badLogin.status}`);

  const loginRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@gmail.com', password: 'admin123' }),
  });
  const login = await loginRes.json();
  if (!login.token) throw new Error(`login failed: ${loginRes.status}`);
  const H = { Authorization: `Bearer ${login.token}` };

  const paths = [
    '/api/admin/dashboard',
    '/api/admin/analytics',
    '/api/admin/staff',
    '/api/admin/members',
    '/api/admin/projects',
    '/api/admin/publications',
    '/api/admin/webinars',
    '/api/admin/events',
    '/api/admin/posts',
    '/api/admin/forms',
    '/api/admin/settings',
    '/api/admin/audit',
    '/api/admin/outbox',
    '/api/admin/notifications',
    '/api/admin/health/deep',
  ];
  for (const p of paths) {
    const r = await fetch(`${BASE}${p}`, { headers: H });
    if (!r.ok) throw new Error(`${p} -> ${r.status}: ${(await r.text()).slice(0, 120)}`);
    const data = await r.json();
    if (data === null || data === undefined) throw new Error(`${p} empty body`);
    console.log('OK', r.status, p);
  }
  console.log('admin tests passed');
}

main().catch((e) => { console.error('admin test failed:', e.message); process.exit(1); });
