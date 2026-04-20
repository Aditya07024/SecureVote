import { query } from '../config/db.js';

const log = async ({ action, actorToken, electionId, metadata }) => {
  const result = await query(
    `INSERT INTO audit_logs (action, actor_token, election_id, metadata)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [action, actorToken || null, electionId || null, JSON.stringify(metadata || {})]
  );

  return result.rows[0];
};

const findByElection = async (electionId, limit = 50, offset = 0) => {
  const result = await query(
    `SELECT *
     FROM audit_logs
     WHERE election_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [electionId, limit, offset]
  );

  return result.rows;
};

const findAll = async (limit = 50, offset = 0) => {
  const result = await query(
    'SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT $1 OFFSET $2',
    [limit, offset]
  );

  return result.rows;
};

export { findAll, findByElection, log };
