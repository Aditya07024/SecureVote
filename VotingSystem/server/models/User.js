import { query } from '../config/db.js';

const publicColumns = `
  id,
  name,
  email,
  role,
  party_id,
  constituency_id,
  is_verified,
  has_voted,
  aadhaar_number,
  is_biometric_registered,
  created_at
`;

const findByEmail = async (email) => {
  const result = await query(
    'SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
    [email]
  );
  return result.rows[0] || null;
};

const findById = async (id) => {
  const result = await query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
  return result.rows[0] || null;
};

const create = async ({
  name,
  email,
  passwordHash,
  aadhaarHash,
  aadhaarNumber = null,
  role = 'voter',
  partyId = null,
  constituencyId = null,
  fingerprintHash = null,
  photoPath = null,
  isBiometricRegistered = false,
}) => {
  const result = await query(
    `INSERT INTO users (
      name,
      email,
      password_hash,
      aadhaar_hash,
      aadhaar_number,
      role,
      party_id,
      constituency_id,
      fingerprint_hash,
      photo_path,
      is_biometric_registered,
      is_verified,
      aadhaar_verified_at
    )
     VALUES ($1, LOWER($2), $3, $4, $5, $6, $7, $8, $9, $10, $11, true, NOW())
     RETURNING ${publicColumns}`,
    [
      name,
      email,
      passwordHash,
      aadhaarHash,
      aadhaarNumber,
      role,
      partyId,
      constituencyId,
      fingerprintHash,
      photoPath,
      isBiometricRegistered,
    ]
  );

  return result.rows[0];
};

const markVoted = async (id, electionId, receiptId, db = { query }) => {
  const result = await db.query(
    `UPDATE users
     SET has_voted = jsonb_set(COALESCE(has_voted, '{}'::jsonb), ARRAY[$2], to_jsonb($3::text), true)
     WHERE id = $1
     RETURNING has_voted`,
    [id, electionId, receiptId]
  );

  return result.rows[0] || null;
};

const hasVoted = async (id, electionId) => {
  const result = await query(
    `SELECT COALESCE(has_voted ? $2, false) AS voted
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [id, electionId]
  );

  return Boolean(result.rows[0]?.voted);
};

const update = async (id, data) => {
  const fieldMap = {
    name: 'name',
    email: 'email',
    role: 'role',
    partyId: 'party_id',
    constituencyId: 'constituency_id',
    fingerprintHash: 'fingerprint_hash',
    photoPath: 'photo_path',
    isBiometricRegistered: 'is_biometric_registered',
    aadhaarVerifiedAt: 'aadhaar_verified_at',
    aadhaarNumber: 'aadhaar_number',
    passwordHash: 'password_hash',
    isVerified: 'is_verified',
  };

  const updates = [];
  const values = [id];
  let paramCount = 2;

  for (const [key, column] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      updates.push(`${column} = $${paramCount++}`);
      values.push(key === 'email' ? String(data[key]).toLowerCase() : data[key]);
    }
  }

  if (!updates.length) {
    return findById(id);
  }

  const result = await query(
    `UPDATE users
     SET ${updates.join(', ')}
     WHERE id = $1
     RETURNING *`,
    values
  );

  return result.rows[0] || null;
};

const updateConstituency = async (id, constituencyId) => {
  const result = await query(
    'UPDATE users SET constituency_id = $2 WHERE id = $1 RETURNING id',
    [id, constituencyId]
  );
  return result.rows[0];
};

export { create, findByEmail, findById, hasVoted, markVoted, update, updateConstituency };
