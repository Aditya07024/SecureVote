import { query } from '../config/db.js';

const withConstituency = `
  SELECT e.*,
         c.name AS constituency_name,
         c.state AS constituency_state,
         c.region_code AS constituency_region_code
  FROM elections e
  LEFT JOIN constituencies c ON c.id = e.constituency_id
`;

const findAll = async () => {
  const result = await query(`${withConstituency} ORDER BY e.created_at DESC`);
  return result.rows;
};

const findById = async (id) => {
  const result = await query(`${withConstituency} WHERE e.id = $1 LIMIT 1`, [id]);
  return result.rows[0] || null;
};

const findActive = async () => {
  const result = await query(
    `${withConstituency}
     WHERE e.status = 'active'
       AND (e.starts_at IS NULL OR e.starts_at <= NOW())
       AND (e.ends_at IS NULL OR e.ends_at >= NOW())
     ORDER BY e.starts_at ASC NULLS LAST, e.created_at ASC
     LIMIT 1`
  );

  return result.rows[0] || null;
};

const findByConstituency = async (constituencyId) => {
  const result = await query(
    `${withConstituency}
     WHERE e.constituency_id = $1
     ORDER BY e.starts_at DESC NULLS LAST, e.created_at DESC`,
    [constituencyId]
  );

  return result.rows;
};

const findPublishedResults = async () => {
  const result = await query(
    `${withConstituency}
     WHERE e.status = 'tallied'
       AND e.result_payload IS NOT NULL
     ORDER BY e.published_at DESC NULLS LAST, e.created_at DESC`
  );

  return result.rows;
};

const create = async ({
  title,
  description,
  constituencyId,
  startsAt,
  endsAt,
  resultDate,
  partyIds,
  createdBy = null,
}) => {
  const result = await query(
    `INSERT INTO elections (
      title,
      description,
      candidates,
      status,
      election_type,
      constituency_ids,
      constituency_id,
      starts_at,
      ends_at,
      result_date,
      party_ids,
      approved_party_ids,
      created_by
    )
     VALUES (
      $1, $2, '[]'::jsonb, 'draft', 'regional', $3, $4, $5, $6, $7, $8, '[]'::jsonb, $9
    )
     RETURNING *`,
    [
      title,
      description,
      JSON.stringify([constituencyId]),
      constituencyId,
      startsAt,
      endsAt,
      resultDate,
      JSON.stringify(partyIds || []),
      createdBy,
    ]
  );

  return result.rows[0];
};

const updateElection = async (id, updates) => {
  const fieldMap = {
    title: 'title',
    description: 'description',
    startsAt: 'starts_at',
    endsAt: 'ends_at',
    resultDate: 'result_date',
    status: 'status',
    partyIds: 'party_ids',
    approvedPartyIds: 'approved_party_ids',
    candidates: 'candidates',
    totalVotes: 'total_votes',
    merkleRoot: 'merkle_root',
    resultPayload: 'result_payload',
    publishedAt: 'published_at',
  };

  const assignments = [];
  const values = [id];
  let index = 2;

  for (const [key, column] of Object.entries(fieldMap)) {
    if (updates[key] !== undefined) {
      assignments.push(`${column} = $${index++}`);
      const value = ['partyIds', 'approvedPartyIds', 'candidates', 'resultPayload'].includes(key)
        ? JSON.stringify(updates[key])
        : updates[key];
      values.push(value);
    }
  }

  if (!assignments.length) {
    return findById(id);
  }

  const result = await query(
    `UPDATE elections
     SET ${assignments.join(', ')}
     WHERE id = $1
     RETURNING *`,
    values
  );

  return result.rows[0] || null;
};

const updateMerkleRoot = async (id, root) => updateElection(id, { merkleRoot: root });
const incrementVotes = async (id, db = { query }) => {
  const result = await db.query(
    'UPDATE elections SET total_votes = total_votes + 1 WHERE id = $1 RETURNING *',
    [id]
  );

  return result.rows[0] || null;
};

export {
  create,
  findActive,
  findAll,
  findByConstituency,
  findById,
  findPublishedResults,
  incrementVotes,
  updateMerkleRoot,
  updateElection,
};
