import { query } from '../config/db.js';

const baseSelect = `
  SELECT p.*,
         u.name AS account_name,
         u.email AS account_email
  FROM parties p
  LEFT JOIN users u ON u.id = p.created_by
`;

const findAll = async () => {
  const result = await query(`${baseSelect} ORDER BY p.created_at DESC`);
  return result.rows;
};

const findById = async (id) => {
  const result = await query(`${baseSelect} WHERE p.id = $1 LIMIT 1`, [id]);
  return result.rows[0] || null;
};

const findByUser = async (userId) => {
  const result = await query(`${baseSelect} WHERE p.created_by = $1 LIMIT 1`, [userId]);
  return result.rows[0] || null;
};

const findApproved = async () => {
  const result = await query(
    `${baseSelect} WHERE p.status = 'approved' ORDER BY p.name ASC`
  );
  return result.rows;
};

const create = async ({
  name,
  symbol,
  description,
  leaderName,
  leaderEmail,
  createdBy,
  registrationNumber = null,
  headquartersAddress = null,
  contactPhone = null,
  contactEmail = null,
  logoUrl = null,
  slogan = null,
  officeBearers = [],
  officeBearerAffidavits = null,
  constitutionText = null,
  internalDemocracyNotes = null,
  membershipRules = null,
  meetingProcedures = null,
  membershipCount = 0,
  registeredVoterMembersCount = 0,
  membershipProof = null,
  ideology = null,
  objectives = null,
  constitutionalCommitment = null,
  declarations = {},
  bankAccountDetails = null,
  panNumber = null,
  fundingSources = null,
  preferredSymbols = [],
  publicationNotice = null,
  applicationFeeAmount = 10000,
  applicationFeeStatus = 'pending',
}) => {
  const result = await query(
    `INSERT INTO parties (
      name,
      symbol,
      description,
      leader_name,
      leader_email,
      registration_number,
      created_by,
      headquarters_address,
      contact_phone,
      contact_email,
      logo_url,
      slogan,
      office_bearers,
      office_bearer_affidavits,
      constitution_text,
      internal_democracy_notes,
      membership_rules,
      meeting_procedures,
      membership_count,
      registered_voter_members_count,
      membership_proof,
      ideology,
      objectives,
      constitutional_commitment,
      declarations,
      bank_account_details,
      pan_number,
      funding_sources,
      preferred_symbols,
      publication_notice,
      application_fee_amount,
      application_fee_status,
      updated_at
    )
     VALUES (
      $1, $2, $3, $4, LOWER($5), $6, $7, $8, $9, LOWER($10), $11, $12, $13, $14,
      $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, UPPER($27),
      $28, $29, $30, $31, $32, NOW()
    )
     RETURNING *`,
    [
      name,
      symbol,
      description,
      leaderName,
      leaderEmail,
      registrationNumber,
      createdBy,
      headquartersAddress,
      contactPhone,
      contactEmail,
      logoUrl,
      slogan,
      JSON.stringify(officeBearers || []),
      officeBearerAffidavits,
      constitutionText,
      internalDemocracyNotes,
      membershipRules,
      meetingProcedures,
      membershipCount || 0,
      registeredVoterMembersCount || 0,
      membershipProof,
      ideology,
      objectives,
      constitutionalCommitment,
      JSON.stringify(declarations || {}),
      bankAccountDetails,
      panNumber,
      fundingSources,
      JSON.stringify(preferredSymbols || []),
      publicationNotice,
      applicationFeeAmount || 10000,
      applicationFeeStatus || 'paid',
    ]
  );

  return result.rows[0];
};

const updateStatus = async (id, status, approvalNotes = null) => {
  const result = await query(
    `UPDATE parties
     SET status = $2,
         approval_notes = COALESCE($3, approval_notes),
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, status, approvalNotes]
  );

  return result.rows[0] || null;
};

export { create, findAll, findApproved, findById, findByUser, updateStatus };
