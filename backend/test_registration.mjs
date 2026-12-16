import process from 'node:process';

const BASE = process.env.API_URL || 'http://127.0.0.1:8787';

async function post(path, body) {
  return fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function main() {
  const stamp = Date.now();

  // Free event registration succeeds.
  {
    const email = `event-${stamp}@example.com`;
    const r = await post('/api/events/campus-laboratory-workshop/register', { name: 'Reg Tester', email });
    if (!r.ok) throw new Error(`event register failed: ${r.status} ${(await r.text()).slice(0, 120)}`);
    const d = await r.json();
    if (!d.ticket) throw new Error('event registration missing ticket');
    console.log('OK event registration');
  }

  // Free webinar registration succeeds.
  {
    const email = `webinar-${stamp}@example.com`;
    const r = await post('/api/webinars/weekly-research-hour-session-1/register', { name: 'Reg Tester', email });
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
    const r = await post('/api/events/campus-laboratory-workshop/register', { email: `noname-${stamp}@example.com` });
    if (r.status !== 400) throw new Error(`expected 400 for missing name, got ${r.status}`);
    console.log('OK event registration validation');
  }

  // Webinar registration without email is rejected.
  {
    const r = await post('/api/webinars/weekly-research-hour-session-1/register', { name: 'No Email' });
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
