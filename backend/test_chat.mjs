import process from 'node:process';

const base = process.env.API_URL || 'http://127.0.0.1:8787';

async function main() {
  const res = await fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'hi', page: '/' }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (typeof data.reply !== 'string' || !data.reply) throw new Error('missing reply');
  if (!Array.isArray(data.suggestions)) throw new Error('missing suggestions');
  const order = await fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Take me to the join page', page: '/' }),
  }).then((response) => response.json());
  if (order.to !== '/join') throw new Error('a page command did not return its page');
  console.log('chat test passed:', data.source || 'unknown');
}

main().catch((error) => {
  console.error('chat test failed:', error.message);
  process.exit(1);
});
