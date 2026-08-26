const fs = require('fs');
const envContent = fs.readFileSync('c:/Users/josel/Documents/A virada/CRM ABR/.env.local', 'utf-8');

let dbUrl = '';
for (const line of envContent.split('\n')) {
  if (line.startsWith('DATABASE_URL=')) {
    dbUrl = line.replace('DATABASE_URL=', '').trim().replace(/^["']|["']$/g, '');
    break;
  }
}

const { Pool } = require('c:/Users/josel/Documents/A virada/CRM ABR/node_modules/pg');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function check() {
  try {
    const res = await pool.query('SELECT * FROM leads ORDER BY created_at DESC LIMIT 10');
    console.log(JSON.stringify(res.rows, null, 2));
  } catch (err) {
    console.error('Error querying DB:', err);
  } finally {
    await pool.end();
  }
}
check();
