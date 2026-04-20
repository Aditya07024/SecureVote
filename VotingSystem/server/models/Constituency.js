import { pool } from '../config/db.js';

class Constituency {
  static async findById(id) {
    const result = await pool.query('SELECT * FROM constituencies WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async findByAadhaarNumber(aadhaarNumber) {
    const result = await pool.query(
      `SELECT * FROM constituencies 
       WHERE aadhaar_range_start <= $1 AND aadhaar_range_end >= $1
       LIMIT 1`,
      [aadhaarNumber]
    );
    return result.rows[0];
  }

  static async findAll() {
    const result = await pool.query('SELECT * FROM constituencies ORDER BY state, name');
    return result.rows;
  }

  static async findByRegionCode(regionCode) {
    const result = await pool.query('SELECT * FROM constituencies WHERE region_code = $1', [regionCode]);
    return result.rows[0];
  }

  static async create(data) {
    const { name, state, regionCode, aadhaarRangeStart, aadhaarRangeEnd, description } = data;
    const result = await pool.query(
      `INSERT INTO constituencies (name, state, region_code, aadhaar_range_start, aadhaar_range_end, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [name, state, regionCode, aadhaarRangeStart, aadhaarRangeEnd, description]
    );
    return result.rows[0];
  }
}

export default Constituency;
