const fs = require('fs');
const path = require('path');
function readEnv(key) {
  const raw = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && m[1] === key) return m[2].trim().replace(/^["']|["']$/g, '');
  }
  return null;
}
const url = readEnv('DATABASE_URL');
if (!url) { console.error('FAILED: DATABASE_URL not found in Dashboard/.env.local'); process.exit(1); }
const needsSsl = /supabase\.co|pooler|sslmode=require/i.test(url);
const sql = fs.readFileSync(path.join(__dirname, '..', 'apply.sql'), 'utf8');
const { Client } = require('pg');
const client = new Client({ connectionString: url, ssl: needsSsl ? { rejectUnauthorized: false } : undefined });
(async () => {
  await client.connect();
  console.log('DB-CONNECT: OK (credentials never printed)');
  try {
    await client.query(sql);
    console.log('APPLY: OK');
  } catch (e) {
    console.log('FAILED: ' + e.message);
    process.exitCode = 1;
  }
  await client.end();
})().catch(e => { console.error('FAILED: ' + e.message); process.exit(1); });
