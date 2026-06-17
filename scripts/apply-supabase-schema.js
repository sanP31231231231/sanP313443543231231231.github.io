/**
 * Применяет database/supabase_schema.sql к проекту Supabase через Postgres.
 *
 * 1. Dashboard → https://supabase.com/dashboard/project/ddvkzszstatbnoazczji/settings/database
 * 2. Connection string → URI, режим «Session» (или Direct).
 * 3. В PowerShell из папки проекта:
 *    $env:DATABASE_URL="postgresql://postgres...."
 *    npm run supabase:apply-schema
 *
 * Пароль — тот, что задавали при создании проекта (Database password).
 */
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const url = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
if (!url || !String(url).trim()) {
  console.error('Задайте переменную окружения DATABASE_URL или SUPABASE_DB_URL (URI из Supabase → Database).');
  process.exit(1);
}

const schemaPath = path.join(__dirname, '..', 'database', 'supabase_schema.sql');
const sql = fs.readFileSync(schemaPath, 'utf8');

const client = new Client({
  connectionString: url.trim(),
  ssl: /localhost|127\.0\.0\.1/i.test(url) ? false : { rejectUnauthorized: false }
});

async function main() {
  await client.connect();
  try {
    await client.query(sql);
    console.log('Готово: выполнен файл', schemaPath);
    console.log('Дальше: вставьте anon key в js/supabase-config.js (Settings → API).');
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
