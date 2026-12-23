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
  const send = async (url, method, body, expected) => {
    const r = await fetch(`${BASE}${url}`, { method, headers: { ...H, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (r.status !== expected) throw new Error(`${method} ${url} -> ${r.status}: ${JSON.stringify(data).slice(0, 160)}`);
    return data;
  };
  // Own form: create, colour it, ask a rating and a time, publish, answer it, then remove it.
  const made = await send('/api/admin/forms', 'POST', { title: `Form test ${Date.now()}`, theme: 'teal', publish: false }, 201);
  const base = `/api/admin/forms/${made.data.id}`;
  const before = (await send('/api/admin/settings', 'GET', null, 200)).data;
  const oldNumber = (Array.isArray(before) ? before.find((row) => row.key === 'payment_bkash')?.value : before?.payment_bkash) || '';
  try {
    await send('/api/admin/settings', 'PUT', { payment_bkash: '01700000000' }, 200);
    await send(`${base}/fields`, 'POST', { label: 'Score', type: 'rating', required: true }, 201);
    await send(`${base}/fields`, 'POST', { label: 'Arrival', type: 'time' }, 201);
    await send(`${base}/fields`, 'POST', { label: 'Part two', type: 'heading', validation: { newPage: true } }, 201);
    await send(`${base}/fields`, 'POST', { label: 'Topics', type: 'checkbox', options: ['AI', 'Data'], validation: { other: true, max: 2 } }, 201);
    await send(`${base}/fields`, 'POST', { label: 'Level', type: 'scale', validation: { scale: 10 } }, 201);
    await send(base, 'PATCH', { publish: true, fee: 50 }, 200);
    const shown = await send(`/api/forms/${made.data.slug}`, 'GET', null, 200);
    if (shown.data.theme !== 'teal' || !shown.data.open || shown.data.payment?.fee !== 50) throw new Error('own form is not shown as saved');
    const refused = await send(`/api/forms/${made.data.slug}/submit`, 'POST', { answers: { score: '9' } }, 400);
    if (!/TrxID/.test(JSON.stringify(refused))) throw new Error('a paid form accepted no transaction id');
    const many = await send(`/api/forms/${made.data.slug}/submit`, 'POST', { answers: { score: '4', topics: ['AI', 'Data', 'Other: Robots'], level: '11' } }, 400);
    if (!/at most 2/.test(JSON.stringify(many)) || !/1 to 10/.test(JSON.stringify(many))) throw new Error('question limits were not applied');
    const done = await send(`/api/forms/${made.data.slug}/submit`, 'POST', { answers: { score: '4', arrival: '10:30', topics: ['AI', 'Other: =Robots'], level: '8' }, payment: { method: 'bKash', sender: '01800000000', trxId: `T${Date.now()}` } }, 201);
    const found = (await send(`/api/admin/submissions?formId=${made.data.id}`, 'GET', null, 200)).data.find((row) => row.code === done.code);
    if (found?.paymentStatus !== 'pending' || found.amount !== 50) throw new Error('payment was not recorded');
    await send(`/api/admin/submissions/${found.id}/payment`, 'PATCH', { paymentStatus: 'paid' }, 200);
    const totals = await send(`${base}/summary`, 'GET', null, 200);
    const topics = totals.data.find((item) => item.name === 'topics');
    if (totals.total !== 1 || !topics.counts.some((item) => item.label === 'Other' && item.n === 1)) throw new Error('summary is wrong');
    const sheet = await fetch(`${BASE}${base}/export`, { headers: H });
    if (!sheet.ok || !(await sheet.text()).includes('AI, Other: =Robots')) throw new Error('CSV export is wrong');
    if (!(await send(`${base}/qr`, 'GET', null, 200)).image.startsWith('data:image/png')) throw new Error('QR code is missing');
    // Approving an answer to an ordinary form must not turn the person into a member.
    await send(`/api/admin/submissions/${found.id}`, 'PATCH', { status: 'approved' }, 200);
    const after = (await send(`/api/admin/submissions/${found.id}`, 'GET', null, 200)).data;
    if (after.memberId) throw new Error('an ordinary form created a member');
    console.log('OK own form');
  } finally {
    await send('/api/admin/settings', 'PUT', { payment_bkash: oldNumber }, 200);
    await send(base, 'DELETE', null, 200);
  }
  // Event door: register, check in by code, issue the certificate and download it.
  const event = (await send('/api/admin/events', 'POST', { title: `Door test ${Date.now()}`, startsAt: new Date(Date.now() + 86400000).toISOString(), status: 'registration_open', publish: true, certificateEnabled: true }, 201)).data;
  try {
    const mail = `door${Date.now()}@example.com`;
    const joined = await send(`/api/events/${event.slug}/register`, 'POST', { name: 'Door Tester', email: mail }, 201);
    const again = await send(`/api/events/${event.slug}/register`, 'POST', { name: 'Someone Else', email: mail }, 200);
    if (again.ticket) throw new Error('a ticket was handed to whoever typed the email');
    const desk = `/api/admin/events/${event.id}`;
    await send(`${desk}/checkin`, 'POST', { code: 'RISY-TKT-NOTREAL' }, 404);
    await send(`${desk}/checkin`, 'POST', { code: joined.ticket.toLowerCase() }, 200);
    if (!(await send(`${desk}/checkin`, 'POST', { code: joined.ticket }, 200)).already) throw new Error('second scan was not noticed');
    if ((await send(`${desk}/certificates`, 'POST', {}, 200)).issued !== 1) throw new Error('certificate was not issued');
    const ticket = (await send(`/api/tickets/${joined.ticket}`, 'GET', null, 200)).data;
    if (!ticket.checkedIn || !ticket.qr.startsWith('data:image/png') || !ticket.certificate) throw new Error('ticket page is incomplete');
    const pdf = await fetch(`${BASE}${ticket.certificate.pdf}`);
    if (!pdf.ok || !(await pdf.text()).startsWith('%PDF')) throw new Error('certificate PDF did not download');
    console.log('OK event door');
  } finally {
    await send(`/api/admin/events/${event.id}`, 'DELETE', null, 200);
  }
  // Webinar: one registration per email, and one certificate however often the job runs.
  const talk = (await send('/api/admin/webinars', 'POST', { title: `Repeat test ${Date.now()}`, startsAt: new Date(Date.now() + 86400000).toISOString(), status: 'registration_open', publish: true, certificateEnabled: true }, 201)).data;
  try {
    const mail = `repeat${Date.now()}@example.com`;
    await send(`/api/webinars/${talk.slug}/register`, 'POST', { name: 'Repeat Tester', email: mail }, 201);
    const second = await send(`/api/webinars/${talk.slug}/register`, 'POST', { name: 'Repeat Tester', email: mail }, 200);
    if (second.token) throw new Error('the registration code was handed to a repeat request');
    const mine = (await send('/api/admin/registrations?kind=webinar', 'GET', null, 200)).data.filter((row) => row.email === mail);
    if (mine.length !== 1) throw new Error(`expected one registration, found ${mine.length}`);
    await send(`/api/admin/registrations/webinar/${mine[0].id}`, 'PATCH', { status: 'attended' }, 200);
    await send(`/api/admin/webinars/${talk.id}`, 'PATCH', { status: 'completed' }, 200);
    await send('/api/admin/automation/run', 'POST', {}, 200);
    await send('/api/admin/automation/run', 'POST', {}, 200);
    const given = (await send('/api/admin/certificates?q=Repeat%20Tester', 'GET', null, 200)).data.filter((row) => row.recipientEmail === mail);
    if (given.length !== 1) throw new Error(`expected one certificate, found ${given.length}`);
    console.log('OK no repeats');
  } finally {
    await send(`/api/admin/webinars/${talk.id}`, 'DELETE', null, 200);
  }
  console.log('admin tests passed');
}

main().catch((e) => { console.error('admin test failed:', e.message); process.exit(1); });
