import 'dotenv/config';
import { db } from './db/index.js';
import { sql } from 'drizzle-orm';
const r = await db.execute(sql`SELECT count(*)::int AS c FROM page_views`);
console.log('type', typeof r, Array.isArray(r));
console.log(JSON.stringify(r).slice(0,300));
process.exit(0);
PY