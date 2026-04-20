import pg from 'pg';

const { Pool } = pg;
const rawDatabaseUrl = process.env.DATABASE_URL;
let databaseUrl = rawDatabaseUrl;
const rejectUnauthorized = process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false';

if (rawDatabaseUrl) {
  const parsedUrl = new URL(rawDatabaseUrl);
  const sslmode = parsedUrl.searchParams.get('sslmode');

  if (sslmode === 'require' || sslmode === 'verify-ca') {
    parsedUrl.searchParams.set('sslmode', 'no-verify');
  }

  databaseUrl = parsedUrl.toString();
}

const sslEnabled =
  process.env.DB_SSL_ENABLED === 'true'
  || (databaseUrl && !databaseUrl.includes('sslmode=disable') && !databaseUrl.includes('localhost'));

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: sslEnabled ? { rejectUnauthorized } : false,
});

pool
  .query('SELECT 1')
  .then(() => {
    console.log('✅ PostgreSQL connected');
  })
  .catch((error) => {
    console.error(`[${new Date().toISOString()}] [error] PostgreSQL connection failed: ${error.message}`);
  });

const query = (text, params) => pool.query(text, params);

export { pool, query };
