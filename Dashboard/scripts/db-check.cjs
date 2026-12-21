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
const { Client } = require('pg');
const client = new Client({ connectionString: url, ssl: needsSsl ? { rejectUnauthorized: false } : undefined });
const queries = [
  ['ORDERS_COLUMNS', "SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' ORDER BY ordinal_position"],
  ['ORDERS_COUNT', "SELECT count(*)::int AS orders_count FROM orders"],
  ['ORDERS_LAST10', "SELECT order_number, status, payment_method, total_bdt, created_at FROM orders ORDER BY created_at DESC NULLS LAST LIMIT 10"],
  ['STATUS_COUNTS', "SELECT status, count(*)::int AS n FROM orders GROUP BY status ORDER BY n DESC"],
  ['ITEMS_SAMPLE', "SELECT order_number, items FROM orders ORDER BY created_at DESC LIMIT 2"],
  ['ROWSECURITY', "SELECT schemaname, tablename, rowsecurity FROM pg_tables WHERE schemaname='public' AND tablename IN ('orders','admin_audit')"],
  ['POLICIES', "SELECT schemaname, tablename, policyname, cmd, roles, qual, with_check FROM pg_policies WHERE schemaname='public' AND tablename IN ('orders','admin_audit')"],
  ['REALTIME_PUBLICATION', "SELECT pubname, schemaname, tablename FROM pg_publication_tables WHERE pubname='supabase_realtime' AND tablename='orders'"],
  ['ORDERS_INDEXES', "SELECT indexname, indexdef FROM pg_indexes WHERE schemaname='public' AND tablename='orders'"],
  ['ADMIN_AUDIT_COLUMNS', "SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND table_name='admin_audit' ORDER BY ordinal_position"],
  ['AUTHENTICATED_GRANTS', "SELECT table_name, privilege_type FROM information_schema.role_table_grants WHERE grantee='authenticated' AND table_schema='public' AND table_name IN ('orders','admin_audit') ORDER BY table_name, privilege_type"],
];
(async () => {
  await client.connect();
  console.log('DB-CONNECT: OK (credentials never printed)');
  for (const [label, sql] of queries) {
    console.log('\n===== ' + label + ' =====');
    console.log('$ ' + sql);
    try {
      const res = await client.query(sql);
      console.log(JSON.stringify(res.rows, null, 2));
      console.log('ROWS: ' + res.rowCount);
    } catch (e) { console.log('FAILED: ' + e.message); }
  }
  await client.end();
})().catch(e => { console.error('FAILED: ' + e.message); process.exit(1); });
