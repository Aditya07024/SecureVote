import { query } from '../config/db.js';

const create = async (
  { electionId, encryptedVote, voterTokenHash, blockHash, previousHash, nonce },
  db = { query }
) => {
  const result = await db.query(
    `INSERT INTO votes (election_id, encrypted_vote, voter_token_hash, block_hash, previous_hash, nonce)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [electionId, encryptedVote, voterTokenHash, blockHash, previousHash, nonce]
  );

  return result.rows[0];
};

const findByReceipt = async (receiptId) => {
  const result = await query('SELECT * FROM votes WHERE receipt_id = $1 LIMIT 1', [receiptId]);
  return result.rows[0] || null;
};

const findByElection = async (electionId) => {
  const result = await query(
    'SELECT * FROM votes WHERE election_id = $1 ORDER BY created_at ASC',
    [electionId]
  );

  return result.rows;
};

const countByElection = async (electionId) => {
  const result = await query(
    'SELECT COUNT(*)::int AS count FROM votes WHERE election_id = $1',
    [electionId]
  );

  return result.rows[0]?.count || 0;
};

export { countByElection, create, findByElection, findByReceipt };
