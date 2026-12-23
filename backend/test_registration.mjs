import process from 'node:process';

const BASE = process.env.API_URL || 'http://127.0.0.1:8787';

async function post(path, body) {
  return fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** The demo records have fixed dates that pass, so the test makes its own. */
async function createSession(resource, title) {
  const login = await (await post('/api/auth/login', { email: process.env.ADMIN_EMAIL || 'admin@gmail.com', password: process.env.ADMIN_PASSWORD || 'admin123' })).json();
  if (!login.token) throw new Error('admin login failed');
  const startsAt = new Date(Date.now() + 30 * 86_400_000).toISOString();
  const r = await fetch(`${BASE}/api/admin/${resource}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${login.token}` },
    body: JSON.stringify({ title, startsAt, status: 'registration_open', publish: true, fee: 0 }),
  });
  if (!r.ok) throw new Error(`create ${resource} failed: ${r.status} ${(await r.text()).slice(0, 160)}`);
  return (await r.json()).data.slug;
}

async function main() {
  const stamp = Date.now();
  const eventSlug = await createSession('events', `Registration test event ${stamp}`);
  const webinarSlug = await createSession('webinars', `Registration test webinar ${stamp}`);

  // Free event registration succeeds.
  {
    const email = `event-${stamp}@example.com`;
    const r = await post(`/api/events/${eventSlug}/register`, { name: 'Reg Tester', email });
    if (!r.ok) throw new Error(`event register failed: ${r.status} ${(await r.text()).slice(0, 120)}`);
    const d = await r.json();
    if (!d.ticket) throw new Error('event registration missing ticket');
    console.log('OK event registration');
  }

  // Free webinar registration succeeds.
  {
    const email = `webinar-${stamp}@example.com`;
    const r = await post(`/api/webinars/${webinarSlug}/register`, { name: 'Reg Tester', email });
    if (!r.ok) throw new Error(`webinar register failed: ${r.status} ${(await r.text()).slice(0, 120)}`);
    const d = await r.json();
    if (!d.token) throw new Error('webinar registration missing token');
    console.log('OK webinar registration');
  }

  // Form submission succeeds.
  {
    const email = `form-${stamp}@example.com`;
    const r = await post('/api/forms/join-risylab/submit', {
      answers: {
        full_name: 'Form Tester',
        email,
        category: 'General Member',
        research_interests: 'AI',
        motivation: 'testing',
        consent: true,
      },
    });
    if (!r.ok) throw new Error(`form submit failed: ${r.status} ${(await r.text()).slice(0, 120)}`);
    const d = await r.json();
    if (!d.code) throw new Error('form submission missing code');
    console.log('OK form submission');
  }

  // Event registration without name is rejected.
  {
    const r = await post(`/api/events/${eventSlug}/register`, { email: `noname-${stamp}@example.com` });
    if (r.status !== 400) throw new Error(`expected 400 for missing name, got ${r.status}`);
    console.log('OK event registration validation');
  }

  // Webinar registration without email is rejected.
  {
    const r = await post(`/api/webinars/${webinarSlug}/register`, { name: 'No Email' });
    if (r.status !== 400) throw new Error(`expected 400 for missing email, got ${r.status}`);
    console.log('OK webinar registration validation');
  }

  // Form submission without consent is rejected.
  {
    const r = await post('/api/forms/join-risylab/submit', {
      answers: {
        full_name: 'No Consent',
        email: `noconsent-${stamp}@example.com`,
        category: 'General Member',
        research_interests: 'AI',
        motivation: 'testing',
      },
    });
    if (r.status !== 400) throw new Error(`expected 400 for missing consent, got ${r.status}`);
    console.log('OK form validation');
  }

  console.log('registration tests passed');
}

main().catch((e) => { console.error('registration test failed:', e.message); process.exit(1); });
