import 'dotenv/config';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { pool } from './config/db.js';

const hashValue = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

const seed = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const constituencies = [
      { name: 'Delhi Central', state: 'Delhi', regionCode: 'DL-001', start: 100000000000, end: 199999999999, description: 'Central Delhi constituency' },
      { name: 'Delhi North', state: 'Delhi', regionCode: 'DL-002', start: 200000000000, end: 299999999999, description: 'North Delhi constituency' },
      { name: 'Mumbai East', state: 'Maharashtra', regionCode: 'MH-001', start: 400000000000, end: 499999999999, description: 'East Mumbai constituency' },
    ];

    for (const constituency of constituencies) {
      await client.query(
        `INSERT INTO constituencies (name, state, region_code, aadhaar_range_start, aadhaar_range_end, description)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (region_code) DO UPDATE SET
           name = EXCLUDED.name,
           state = EXCLUDED.state,
           description = EXCLUDED.description`,
        [
          constituency.name,
          constituency.state,
          constituency.regionCode,
          constituency.start,
          constituency.end,
          constituency.description,
        ]
      );
    }

    const centralConstituency = await client.query(
      'SELECT * FROM constituencies WHERE region_code = $1 LIMIT 1',
      ['DL-001']
    );
    const constituencyId = centralConstituency.rows[0].id;

    const partyPasswordHash = await bcrypt.hash('Party@1234', 12);
    const voterPasswordHash = await bcrypt.hash('Voter@1234', 12);

    const partyUserResult = await client.query(
      `INSERT INTO users (name, email, password_hash, role, aadhaar_hash, is_verified, party_id)
       VALUES ($1, LOWER($2), $3, 'party', $4, true, NULL)
       ON CONFLICT (email) DO UPDATE SET
         name = EXCLUDED.name,
         password_hash = EXCLUDED.password_hash
       RETURNING id`,
      ['Progressive Party Leader', 'party@civicchain.in', partyPasswordHash, hashValue('party@civicchain.in')]
    );
    const partyUserId = partyUserResult.rows[0].id;

    const partyResult = await client.query(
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
        office_bearers,
        office_bearer_affidavits,
        constitution_text,
        internal_democracy_notes,
        membership_rules,
        meeting_procedures,
        membership_count,
        registered_voter_members_count,
        ideology,
        objectives,
        constitutional_commitment,
        declarations,
        bank_account_details,
        pan_number,
        preferred_symbols,
        publication_notice,
        application_fee_status,
        status,
        updated_at
      )
       VALUES (
        $1, $2, $3, $4, LOWER($5), $6, $7, $8, $9, LOWER($10), $11, $12, $13,
        $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, 'paid', 'approved', NOW()
      )
       ON CONFLICT (registration_number) DO UPDATE SET
         name = EXCLUDED.name,
         leader_name = EXCLUDED.leader_name,
         leader_email = EXCLUDED.leader_email,
         status = 'approved',
         updated_at = NOW()
       RETURNING id`,
      [
        'Progressive Party',
        'PP',
        'A seeded party for the redesigned voting workflow',
        'Progressive Party Leader',
        'party@civicchain.in',
        'PP-2026-001',
        partyUserId,
        'New Delhi, India',
        '9999999999',
        'party@civicchain.in',
        JSON.stringify(['President - Progressive Party Leader', 'Secretary - Demo Secretary']),
        'All office bearers have filed declarations.',
        'Seeded constitution text',
        'Internal elections every two years',
        'Open membership to registered voters',
        'Quarterly executive meetings',
        250,
        250,
        'Constitutional reform and transparent governance',
        'Participate in elections with accountable candidates',
        'Commitment to the Constitution of India and secular democracy',
        JSON.stringify({ noHatred: true, noViolence: true }),
        'State Bank of India - 1234567890',
        'ABCDE1234F',
        JSON.stringify(['PP', 'Lamp', 'Book']),
        'Public notice published in two newspapers',
      ]
    );
    const partyId = partyResult.rows[0].id;

    await client.query('UPDATE users SET party_id = $2 WHERE id = $1', [partyUserId, partyId]);

    await client.query(
      `INSERT INTO users (
        name,
        email,
        password_hash,
        role,
        aadhaar_hash,
        aadhaar_number,
        is_verified,
        constituency_id,
        fingerprint_hash,
        photo_path,
        is_biometric_registered
      )
       VALUES ($1, LOWER($2), $3, 'voter', $4, $5, true, $6, $7, $8, true)
       ON CONFLICT (email) DO UPDATE SET
         password_hash = EXCLUDED.password_hash,
         constituency_id = EXCLUDED.constituency_id,
         fingerprint_hash = EXCLUDED.fingerprint_hash,
         photo_path = EXCLUDED.photo_path,
         is_biometric_registered = true`,
      [
        'Test Voter',
        'voter@civicchain.in',
        voterPasswordHash,
        hashValue('150000000000'),
        150000000000,
        constituencyId,
        hashValue('demo-fingerprint'),
        hashValue('demo-photo'),
      ]
    );

    const electionResult = await client.query(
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
        approved_party_ids
      )
       VALUES (
        $1, $2, $3, 'draft', 'regional', $4, $5, NOW(), NOW() + INTERVAL '7 days',
        NOW() + INTERVAL '8 days', $6, $7
      )
       RETURNING id`,
      [
        'Delhi Central Assembly Election 2026',
        'Seeded election for the redesigned workflow',
        JSON.stringify([]),
        JSON.stringify([constituencyId]),
        constituencyId,
        JSON.stringify([partyId]),
        JSON.stringify([]),
      ]
    );
    const electionId = electionResult.rows[0].id;

    const submissionResult = await client.query(
      `INSERT INTO party_election_submissions (
        party_id, election_id, candidate_name, candidate_symbol, manifesto, propaganda, status, updated_at
      )
       VALUES ($1, $2, $3, $4, $5, $6, 'approved', NOW())
       ON CONFLICT (party_id, election_id)
       DO UPDATE SET
         candidate_name = EXCLUDED.candidate_name,
         candidate_symbol = EXCLUDED.candidate_symbol,
         manifesto = EXCLUDED.manifesto,
         propaganda = EXCLUDED.propaganda,
         status = 'approved',
         updated_at = NOW()
       RETURNING id`,
      [
        partyId,
        electionId,
        'Asha Verma',
        'PP',
        'Transparent public service and clean local governance.',
        'Development-first campaign focused on civic services.',
      ]
    );

    await client.query(
      `UPDATE elections
       SET approved_party_ids = $2,
           candidates = $3
       WHERE id = $1`,
      [
        electionId,
        JSON.stringify([partyId]),
        JSON.stringify([
          {
            id: submissionResult.rows[0].id,
            partyId,
            name: 'Asha Verma',
            symbol: 'PP',
            party: 'Progressive Party',
            manifesto: 'Transparent public service and clean local governance.',
            propaganda: 'Development-first campaign focused on civic services.',
          },
        ]),
      ]
    );

    await client.query('COMMIT');
    console.log('Seed completed for redesigned voting workflow');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

seed().catch((error) => {
  console.error(`[${new Date().toISOString()}] [error] Seed failed: ${error.message}`);
  process.exit(1);
});
