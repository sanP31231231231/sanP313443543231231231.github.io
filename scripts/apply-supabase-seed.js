/**
 * Применяет database/supabase_seed.sql (демо-данные).
 * Требуется DATABASE_URL — как у scripts/apply-supabase-schema.js
 */
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const url = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
if (!url || !String(url).trim()) {
  console.error('Задайте DATABASE_URL или SUPABASE_DB_URL.');
  process.exit(1);
}

const seedPath = path.join(__dirname, '..', 'database', 'supabase_seed.sql');
const sql = fs.readFileSync(seedPath, 'utf8');

const client = new Client({
  connectionString: url.trim(),
  ssl: /localhost|127\.0\.0\.1/i.test(url) ? false : { rejectUnauthorized: false }
});

async function main() {
  await client.connect();
  try {
    await client.query(sql);
    console.log('Готово: ' + seedPath);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
