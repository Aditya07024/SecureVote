import { pool } from '../config/db.js';

class Candidate {
  static async create(data) {
    const { partyId, constituencyId, name, symbol, description, biography, addedBy } = data;
    const result = await pool.query(
      `INSERT INTO candidates (party_id, constituency_id, name, symbol, description, biography, added_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [partyId, constituencyId, name, symbol, description, biography, addedBy]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await pool.query('SELECT * FROM candidates WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async findByConstituency(constituencyId) {
    const result = await pool.query(
      `SELECT c.*, p.name as party_name, p.symbol as party_symbol 
       FROM candidates c
       JOIN parties p ON c.party_id = p.id
       WHERE c.constituency_id = $1
       ORDER BY c.created_at`,
      [constituencyId]
    );
    return result.rows;
  }

  static async findByPartyAndConstituency(partyId, constituencyId) {
    const result = await pool.query(
      'SELECT * FROM candidates WHERE party_id = $1 AND constituency_id = $2',
      [partyId, constituencyId]
    );
    return result.rows;
  }

  static async findByParty(partyId) {
    const result = await pool.query(
      `SELECT c.*, con.name as constituency_name
       FROM candidates c
       JOIN constituencies con ON c.constituency_id = con.id
       WHERE c.party_id = $1
       ORDER BY con.name`,
      [partyId]
    );
    return result.rows;
  }

  static async update(id, data) {
    const { symbol, description, biography } = data;
    const result = await pool.query(
      'UPDATE candidates SET symbol = $1, description = $2, biography = $3 WHERE id = $4 RETURNING *',
      [symbol, description, biography, id]
    );
    return result.rows[0];
  }

  static async delete(id) {
    const result = await pool.query('DELETE FROM candidates WHERE id = $1 RETURNING id', [id]);
    return result.rows[0];
  }
}

export default Candidate;
