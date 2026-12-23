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
  // Own form: create, colour it, ask a rating and a time, publish, answer it, then remove it.
  const send = async (url, method, body, expected) => {
    const r = await fetch(`${BASE}${url}`, { method, headers: { ...H, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (r.status !== expected) throw new Error(`${method} ${url} -> ${r.status}: ${JSON.stringify(data).slice(0, 160)}`);
    return data;
  };
  const made = await send('/api/admin/forms', 'POST', { title: `Form test ${Date.now()}`, theme: 'teal', publish: false }, 201);
  const base = `/api/admin/forms/${made.data.id}`;
  const before = (await send('/api/admin/settings', 'GET', null, 200)).data;
  const oldNumber = (Array.isArray(before) ? before.find((row) => row.key === 'payment_bkash')?.value : before?.payment_bkash) || '';
  try {
    await send('/api/admin/settings', 'PUT', { payment_bkash: '01700000000' }, 200);
    await send(`${base}/fields`, 'POST', { label: 'Score', type: 'rating', required: true }, 201);
    await send(`${base}/fields`, 'POST', { label: 'Arrival', type: 'time' }, 201);
    await send(base, 'PATCH', { publish: true, fee: 50 }, 200);
    const shown = await send(`/api/forms/${made.data.slug}`, 'GET', null, 200);
    if (shown.data.theme !== 'teal' || !shown.data.open || shown.data.payment?.fee !== 50) throw new Error('own form is not shown as saved');
    const refused = await send(`/api/forms/${made.data.slug}/submit`, 'POST', { answers: { score: '9' } }, 400);
    if (!/TrxID/.test(JSON.stringify(refused))) throw new Error('a paid form accepted no transaction id');
    const done = await send(`/api/forms/${made.data.slug}/submit`, 'POST', { answers: { score: '4', arrival: '10:30' }, payment: { method: 'bKash', sender: '01800000000', trxId: `T${Date.now()}` } }, 201);
    const found = (await send(`/api/admin/submissions?formId=${made.data.id}`, 'GET', null, 200)).data.find((row) => row.code === done.code);
    if (found?.paymentStatus !== 'pending' || found.amount !== 50) throw new Error('payment was not recorded');
    await send(`/api/admin/submissions/${found.id}/payment`, 'PATCH', { paymentStatus: 'paid' }, 200);
    // Approving an answer to an ordinary form must not turn the person into a member.
    await send(`/api/admin/submissions/${found.id}`, 'PATCH', { status: 'approved' }, 200);
    const after = (await send(`/api/admin/submissions/${found.id}`, 'GET', null, 200)).data;
    if (after.memberId) throw new Error('an ordinary form created a member');
    console.log('OK own form');
  } finally {
    await send('/api/admin/settings', 'PUT', { payment_bkash: oldNumber }, 200);
    await send(base, 'DELETE', null, 200);
  }
  console.log('admin tests passed');
}

main().catch((e) => { console.error('admin test failed:', e.message); process.exit(1); });
