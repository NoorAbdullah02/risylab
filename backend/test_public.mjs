import process from 'node:process';

const BASE = process.env.API_URL || 'http://127.0.0.1:8787';

async function hit(path, assertFn) {
  const r = await fetch(`${BASE}${path}`);
  if (!r.ok) throw new Error(`${path} -> ${r.status}: ${(await r.text()).slice(0, 120)}`);
  const data = await r.json();
  if (assertFn) assertFn(data);
  console.log('OK', r.status, path);
  return data;
}

async function main() {
  await hit('/api/health', (d) => { if (!d.ok) throw new Error('health not ok'); });
  const members = await hit('/api/members', (d) => { if (!Array.isArray(d.data) || !d.data.length) throw new Error('members missing'); });
  await hit(`/api/members/${members.data[0].id}`, (d) => { if (!d.data?.id) throw new Error('member detail missing'); });
  await hit('/api/webinars', (d) => { if (!Array.isArray(d.data) || !d.data.length) throw new Error('webinars missing'); });
  await hit('/api/webinars/weekly-research-hour-session-0', (d) => { if (!d.data?.slug) throw new Error('webinar detail missing'); });
  await hit('/api/events', (d) => { if (!Array.isArray(d.data) || !d.data.length) throw new Error('events missing'); });
  await hit('/api/events/campus-laboratory-workshop', (d) => { if (!d.data?.slug) throw new Error('event detail missing'); });
  await hit('/api/posts', (d) => { if (!Array.isArray(d.data) || !d.data.length) throw new Error('posts missing'); });
  await hit('/api/posts/nature-and-health-roundtable', (d) => { if (!d.data?.slug) throw new Error('post detail missing'); });
  const search = await hit('/api/search?q=research', (d) => { if (!Array.isArray(d.data)) throw new Error('search missing'); });
  if (!search.data.length) throw new Error('search empty');
  const form = await hit('/api/forms/join-risylab', (d) => { if (!d.data?.slug || !Array.isArray(d.data.fields)) throw new Error('form missing'); });
  console.log('public tests passed');
}

main().catch((e) => { console.error('public test failed:', e.message); process.exit(1); });
