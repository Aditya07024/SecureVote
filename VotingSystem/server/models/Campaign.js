import { pool } from '../config/db.js';

class Campaign {
  static async create(data) {
    const { candidateId, title, content, imagePaths } = data;
    const result = await pool.query(
      `INSERT INTO campaigns (candidate_id, title, content, image_paths)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [candidateId, title, content, JSON.stringify(imagePaths || [])]
    );
    const row = result.rows[0];
    row.image_paths = JSON.parse(row.image_paths);
    return row;
  }

  static async findById(id) {
    const result = await pool.query('SELECT * FROM campaigns WHERE id = $1', [id]);
    if (result.rows[0]) {
      result.rows[0].image_paths = JSON.parse(result.rows[0].image_paths);
    }
    return result.rows[0];
  }

  static async findByCandidate(candidateId) {
    const result = await pool.query(
      'SELECT * FROM campaigns WHERE candidate_id = $1 ORDER BY created_at DESC',
      [candidateId]
    );
    return result.rows.map(row => ({
      ...row,
      image_paths: JSON.parse(row.image_paths)
    }));
  }

  static async findByParty(partyId) {
    const result = await pool.query(
      `SELECT c.* FROM campaigns c
       JOIN candidates cand ON c.candidate_id = cand.id
       WHERE cand.party_id = $1
       ORDER BY c.created_at DESC`,
      [partyId]
    );
    return result.rows.map(row => ({
      ...row,
      image_paths: JSON.parse(row.image_paths)
    }));
  }

  static async update(id, data) {
    const { title, content, imagePaths } = data;
    const result = await pool.query(
      'UPDATE campaigns SET title = $1, content = $2, image_paths = $3 WHERE id = $4 RETURNING *',
      [title, content, JSON.stringify(imagePaths || []), id]
    );
    if (result.rows[0]) {
      result.rows[0].image_paths = JSON.parse(result.rows[0].image_paths);
    }
    return result.rows[0];
  }

  static async delete(id) {
    const result = await pool.query('DELETE FROM campaigns WHERE id = $1 RETURNING id', [id]);
    return result.rows[0];
  }

  static async deleteByCandidate(candidateId) {
    const result = await pool.query('DELETE FROM campaigns WHERE candidate_id = $1 RETURNING id', [candidateId]);
    return result.rows;
  }
}

export default Campaign;
