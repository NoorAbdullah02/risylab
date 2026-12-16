import process from 'node:process';

const BASE = process.env.API_URL || 'http://127.0.0.1:8787';

async function main() {
  // Login as admin.
  const loginRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@gmail.com', password: 'admin123' }),
  });
  const login = await loginRes.json();
  if (!login.token) throw new Error(`admin login failed: ${loginRes.status}`);
  const H = { Authorization: `Bearer ${login.token}`, 'Content-Type': 'application/json' };

  // Create a paid webinar.
  const createRes = await fetch(`${BASE}/api/admin/webinars`, {
    method: 'POST',
    headers: H,
    body: JSON.stringify({
      title: 'Paid Test Webinar',
      topic: 'Testing paid registration',
      description: 'Temporary paid webinar for automated tests.',
      startsAt: '2027-02-01T14:00:00Z',
      endsAt: '2027-02-01T16:00:00Z',
      timezone: 'Asia/Dhaka',
      durationMin: 120,
      capacity: 10,
      fee: 100,
      status: 'registration_open',
      publish: true,
    }),
  });
  const created = await createRes.json();
  if (!createRes.ok) throw new Error(`create webinar failed: ${createRes.status} ${JSON.stringify(created).slice(0, 120)}`);
  const slug = created.data.slug;
  const id = created.data.id;

  try {
    // Registration without TrxID is rejected.
    {
      const r = await fetch(`${BASE}/api/webinars/${slug}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Paid Tester', email: `paid-noref-${Date.now()}@example.com` }),
      });
      if (r.status !== 400) throw new Error(`expected 400 without TrxID, got ${r.status}`);
      console.log('OK paid registration rejects missing TrxID');
    }

    // Registration with TrxID succeeds.
    {
      const r = await fetch(`${BASE}/api/webinars/${slug}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Paid Tester', email: `paid-ref-${Date.now()}@example.com`, paymentRef: 'TRX123456' }),
      });
      if (!r.ok) throw new Error(`paid register failed: ${r.status} ${(await r.text()).slice(0, 120)}`);
      const d = await r.json();
      if (!d.token) throw new Error('paid registration missing token');
      if (!d.paymentPending) throw new Error('paid registration should be payment pending');
      console.log('OK paid registration accepts TrxID');
    }
  } finally {
    // Clean up.
    await fetch(`${BASE}/api/admin/webinars/${id}`, { method: 'DELETE', headers: H }).catch(() => {});
  }

  console.log('paid webinar tests passed');
}

main().catch((e) => { console.error('paid webinar test failed:', e.message); process.exit(1); });
