import { query } from '../config/db.js';

const baseSelect = `
  SELECT pm.*,
         c.name AS constituency_name,
         c.state AS constituency_state,
         u.name AS created_by_name
  FROM party_members pm
  LEFT JOIN constituencies c ON c.id = pm.constituency_id
  LEFT JOIN users u ON u.id = pm.created_by
`;

const findAll = async (partyId) => {
  const result = await query(`${baseSelect} WHERE pm.party_id = $1 ORDER BY pm.created_at DESC`, [partyId]);
  return result.rows;
};

const findById = async (id) => {
  const result = await query(`${baseSelect} WHERE pm.id = $1 LIMIT 1`, [id]);
  return result.rows[0] || null;
};

const create = async ({
  partyId,
  name,
  email,
  phone,
  age,
  gender,
  address,
  state,
  district,
  constituencyId,
  role,
  joinDate,
  membershipId,
  aadhaarNumber,
  panNumber,
  voterId,
  photoPath,
  idProofPath,
  previousExperience,
  criminalRecord,
  assetsDeclaration,
  affidavitPath,
  membershipType,
  activeStatus,
  createdBy,
}) => {
  const result = await query(`
    INSERT INTO party_members (
      party_id, name, email, phone, age, gender, address, state, district,
      constituency_id, role, join_date, membership_id, aadhaar_number,
      pan_number, voter_id, photo_path, id_proof_path, previous_experience,
      criminal_record, assets_declaration, affidavit_path, membership_type,
      active_status, created_by
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
      $16, $17, $18, $19, $20, $21, $22, $23, $24, $25
    ) RETURNING *
  `, [
    partyId, name, email, phone, age, gender, address, state, district,
    constituencyId, role, joinDate, membershipId, aadhaarNumber,
    panNumber, voterId, photoPath, idProofPath, previousExperience,
    criminalRecord, assetsDeclaration, affidavitPath, membershipType,
    activeStatus, createdBy
  ]);
  return result.rows[0];
};

const update = async (id, updates) => {
  const fields = Object.keys(updates);
  const values = Object.values(updates);
  const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');
  const result = await query(
    `UPDATE party_members SET ${setClause}, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id, ...values]
  );
  return result.rows[0];
};

const remove = async (id) => {
  await query('DELETE FROM party_members WHERE id = $1', [id]);
};

export default {
  findAll,
  findById,
  create,
  update,
  remove,
};