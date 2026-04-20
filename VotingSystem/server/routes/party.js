import express from 'express';
import { pool } from '../config/db.js';
import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';
import * as AuditLog from '../models/AuditLog.js';
import * as Election from '../models/Election.js';
import * as Party from '../models/Party.js';
import * as User from '../models/User.js';

const router = express.Router();

router.get('/approved', async (_req, res, next) => {
  try {
    const parties = await Party.findApproved();
    return res.status(200).json({ success: true, data: { parties } });
  } catch (error) {
    next(error);
  }
});

router.use(authenticate, authorize('party'));

router.get('/me', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user?.party_id) {
      return res.status(404).json({ success: false, error: 'Party profile not found' });
    }

    const party = await Party.findById(user.party_id);
    return res.status(200).json({ success: true, data: { party } });
  } catch (error) {
    next(error);
  }
});

router.get('/elections', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user?.party_id) {
      return res.status(404).json({ success: false, error: 'Party profile not found' });
    }

    const elections = await Election.findAll();
    const submissionResult = await pool.query(
      'SELECT * FROM party_election_submissions WHERE party_id = $1',
      [user.party_id]
    );
    const submissionMap = new Map(
      submissionResult.rows.map((row) => [row.election_id, row])
    );

    const scopedElections = elections.map((election) => ({
      ...election,
      invited: (election.party_ids || []).includes(user.party_id),
      application: submissionMap.get(election.id) || null,
    }));

    return res.status(200).json({ success: true, data: { elections: scopedElections } });
  } catch (error) {
    next(error);
  }
});

router.post('/elections/:id/apply', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user?.party_id) {
      return res.status(404).json({ success: false, error: 'Party profile not found' });
    }

    const party = await Party.findById(user.party_id);
    const election = await Election.findById(req.params.id);

    if (!party || !election) {
      return res.status(404).json({ success: false, error: 'Party or election not found' });
    }

    if (party.status !== 'approved') {
      return res.status(403).json({ success: false, error: 'Only commission-approved parties can apply to elections' });
    }

    if (!(election.party_ids || []).includes(party.id)) {
      return res.status(403).json({ success: false, error: 'This party is not invited for the selected election' });
    }

    const {
      candidateName,
      candidateSymbol,
      manifesto,
      propaganda,
      headquartersAddress,
      contactPhone,
      contactEmail,
      officeBearers,
      officeBearerAffidavits,
      constitutionText,
      internalDemocracyNotes,
      membershipRules,
      meetingProcedures,
      membershipCount,
      membershipProof,
      ideology,
      objectives,
      constitutionalCommitment,
      declarations,
      bankAccountDetails,
      panNumber,
      fundingSources,
      preferredSymbols,
      publicationNotice,
      applicationFeeAmount,
      applicationFeeStatus,
    } = req.body;

    if (
      !candidateName || !candidateSymbol || !manifesto || !propaganda
      || !headquartersAddress || !contactPhone || !contactEmail
      || !constitutionText || !internalDemocracyNotes || !membershipRules
      || !meetingProcedures || !membershipCount || !ideology || !objectives
      || !constitutionalCommitment || !bankAccountDetails || !panNumber || !publicationNotice
    ) {
      return res.status(400).json({ success: false, error: 'Complete nomination form is required for election approval' });
    }

    const result = await pool.query(
      `INSERT INTO party_election_submissions (
        party_id, election_id, candidate_name, candidate_symbol, manifesto, propaganda,
        headquarters_address, contact_phone, contact_email, office_bearers, office_bearer_affidavits,
        constitution_text, internal_democracy_notes, membership_rules, meeting_procedures,
        membership_count, membership_proof, ideology, objectives, constitutional_commitment,
        declarations, bank_account_details, pan_number, funding_sources, preferred_symbols,
        publication_notice, application_fee_amount, application_fee_status, status, updated_at
      )
       VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, LOWER($9), $10, $11, $12, $13, $14, $15,
        $16, $17, $18, $19, $20, $21, $22, UPPER($23), $24, $25,
        $26, $27, $28, 'pending', NOW()
       )
       ON CONFLICT (party_id, election_id)
       DO UPDATE SET
         candidate_name = EXCLUDED.candidate_name,
         candidate_symbol = EXCLUDED.candidate_symbol,
         manifesto = EXCLUDED.manifesto,
         propaganda = EXCLUDED.propaganda,
         headquarters_address = EXCLUDED.headquarters_address,
         contact_phone = EXCLUDED.contact_phone,
         contact_email = EXCLUDED.contact_email,
         office_bearers = EXCLUDED.office_bearers,
         office_bearer_affidavits = EXCLUDED.office_bearer_affidavits,
         constitution_text = EXCLUDED.constitution_text,
         internal_democracy_notes = EXCLUDED.internal_democracy_notes,
         membership_rules = EXCLUDED.membership_rules,
         meeting_procedures = EXCLUDED.meeting_procedures,
         membership_count = EXCLUDED.membership_count,
         membership_proof = EXCLUDED.membership_proof,
         ideology = EXCLUDED.ideology,
         objectives = EXCLUDED.objectives,
         constitutional_commitment = EXCLUDED.constitutional_commitment,
         declarations = EXCLUDED.declarations,
         bank_account_details = EXCLUDED.bank_account_details,
         pan_number = EXCLUDED.pan_number,
         funding_sources = EXCLUDED.funding_sources,
         preferred_symbols = EXCLUDED.preferred_symbols,
         publication_notice = EXCLUDED.publication_notice,
         application_fee_amount = EXCLUDED.application_fee_amount,
         application_fee_status = EXCLUDED.application_fee_status,
         status = 'pending',
         review_notes = NULL,
         updated_at = NOW()
       RETURNING *`,
      [
        party.id,
        election.id,
        candidateName,
        candidateSymbol,
        manifesto,
        propaganda,
        headquartersAddress,
        contactPhone,
        contactEmail,
        JSON.stringify(officeBearers || []),
        officeBearerAffidavits || null,
        constitutionText,
        internalDemocracyNotes,
        membershipRules,
        meetingProcedures,
        membershipCount,
        membershipProof || null,
        ideology,
        objectives,
        constitutionalCommitment,
        JSON.stringify(declarations || {}),
        bankAccountDetails,
        panNumber,
        fundingSources || null,
        JSON.stringify(preferredSymbols || []),
        publicationNotice,
        applicationFeeAmount || 10000,
        applicationFeeStatus || 'pending',
      ]
    );

    await AuditLog.log({
      action: 'PARTY_ELECTION_SUBMISSION',
      actorToken: null,
      electionId: election.id,
      metadata: { partyId: party.id, submissionId: result.rows[0].id },
    });

    return res.status(200).json({ success: true, data: { submission: result.rows[0] } });
  } catch (error) {
    next(error);
  }
});

export default router;
