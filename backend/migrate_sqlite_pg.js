import 'dotenv/config';
import Database from 'better-sqlite3';
import pg from 'pg';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const sqlitePath = join(here, '..', 'data', 'risy.db');

const sqlite = new Database(sqlitePath, { readonly: true });
const validUserIds = new Set(sqlite.prepare('SELECT id FROM users').all().map(r=>r.id));
const isLocalDb = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || '');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: isLocalDb ? false : { rejectUnauthorized: false } });

const SKIP = new Set(['migrations', '__drizzle_migrations']);

async function pgColumns(table) {
  const r = await pool.query(
    `SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND table_name=$1`,
    [table]
  );
  return r.rows;
}

async function pgTables() {
  const r = await pool.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'`);
  return r.rows.map(x => x.table_name);
}

function sqliteTables() {
  return sqlite.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`).all().map(r => r.name);
}

async function main() {
  const ptables = new Set(await pgTables());
  const stables = sqliteTables().filter(t => !SKIP.has(t) && ptables.has(t));
  console.log('tables to migrate:', stables.length);

  // Preload metadata
  const meta = {};
  for (const t of stables) {
    const cols = await pgColumns(t);
    const colType = Object.fromEntries(cols.map(c => [c.column_name, c.data_type]));
    const sqliteCols = sqlite.prepare(`PRAGMA table_info("${t}")`).all().map(c => c.name);
    const common = cols.map(c => c.column_name).filter(c => sqliteCols.includes(c));
    const rows = common.length ? sqlite.prepare(`SELECT ${common.map(c=>`"${c}"`).join(',')} FROM "${t}"`).all() : [];
    meta[t] = { colType, common, rows };
  }

  await pool.query(`TRUNCATE TABLE ${stables.map(t=>`"${t}"`).join(',')} CASCADE`);
  console.log('cleared tables');

  // Insert in passes (parents first)
  const pending = new Set(stables.filter(t => meta[t].rows.length));
  let pass = 0;
  while (pending.size) {
    pass++;
    let progress = false;
    for (const t of [...pending]) {
      const { colType, common, rows } = meta[t];
      const placeholders = common.map((_, i) => `$${i+1}`).join(',');
      const sql = `INSERT INTO "${t}" (${common.map(c=>`"${c}"`).join(',')}) VALUES (${placeholders})`;
      let ok = true;
      let n = 0;
      await pool.query('BEGIN');
      try {
      for (const row of rows) {
        const vals = common.map(c => {
          const v = row[c];
          if (colType[c] === 'boolean') {
            if (v === null) return null;
            return v === 1 || v === true || v === '1' || v === 't';
          }
          if (t === 'members' && c === 'user_id' && v !== null && !validUserIds.has(v)) return null;
          return v;
        });
        try {
          await pool.query(sql, vals);
          n++;
        } catch (e) {
          ok = false;
          if (!e.message.includes('foreign key')) {
            console.error('ERR', t, e.message);
            throw e;
          }
          break;
        }
      }
      if (ok) {
        await pool.query('COMMIT');
      } else {
        await pool.query('ROLLBACK');
      }
      } catch (e) {
        await pool.query('ROLLBACK');
        throw e;
      }
      if (ok) {
        pending.delete(t);
        progress = true;
        console.log(`${t}: inserted ${n}/${rows.length}`);
      }
    }
    if (!progress && pending.size) {
      console.error('Could not insert remaining:', [...pending]);
      // print one error
      for (const t of pending) {
        const { colType, common, rows } = meta[t];
        const placeholders = common.map((_, i) => `$${i+1}`).join(',');
        const sql = `INSERT INTO "${t}" (${common.map(c=>`"${c}"`).join(',')}) VALUES (${placeholders})`;
        const row = rows[0];
        const vals = common.map(c => {
          const v = row[c];
          if (colType[c] === 'boolean') return v === 1 || v === true;
          return v;
        });
        try { await pool.query(sql, vals); }
        catch (e) { console.error('BLOCKED', t, e.message); }
        break;
      }
      break;
    }
  }

  console.log('DONE');
  await pool.end();
  sqlite.close();
}

export { main };

const isDirect = process.argv[1] && process.argv[1].endsWith('migrate_sqlite_pg.js');
if (isDirect) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
