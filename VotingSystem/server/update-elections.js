import 'dotenv/config';
import { pool } from './config/db.js';

try {
  await pool.query('ALTER TABLE elections ADD COLUMN IF NOT EXISTS election_type TEXT DEFAULT \'regional\'');
  await pool.query('ALTER TABLE elections ADD COLUMN IF NOT EXISTS constituency_ids JSONB DEFAULT \'[]\'');
  console.log('✅ Elections table updated with new columns');
  await pool.end();
} catch (e) {
  console.error('❌ Error:', e.message);
  process.exit(1);
}
