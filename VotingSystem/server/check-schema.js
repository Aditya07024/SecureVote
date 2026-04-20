import 'dotenv/config';
import { pool } from './config/db.js';

const result = await pool.query('SELECT column_name FROM information_schema.columns WHERE table_name = \'elections\' ORDER BY ordinal_position');
console.log('Elections columns:', result.rows.map(r => r.column_name).join(', '));
await pool.end();
