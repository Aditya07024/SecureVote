import express from 'express';
import { pool } from '../config/db.js';
import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';
import * as AuditLog from '../models/AuditLog.js';
import Constituency from '../models/Constituency.js';
import * as Election from '../models/Election.js';
import * as Party from '../models/Party.js';
import * as Vote from '../models/Vote.js';
import { buildTree, publishRoot } from '../services/merkleTree.js';
import { decryptVote } from '../services/voteChain.js';

const router = express.Router();

const refreshElectionCandidates = async (electionId) => {
  const submissionResult = await pool.query(
    `SELECT s.id,
            s.party_id,
            s.candidate_name,
            s.candidate_symbol,
            s.manifesto,
            s.propaganda,
            s.status,
            p.name AS party_name,
            p.symbol AS party_symbol
     FROM party_election_submissions s
     JOIN parties p ON p.id = s.party_id
     WHERE s.election_id = $1`,
    [electionId]
  );

  const approvedSubmissions = submissionResult.rows.filter((row) => row.status === 'approved');
  const approvedPartyIds = approvedSubmissions.map((row) => row.party_id);
  const candidates = approvedSubmissions.map((row) => ({
    id: row.id,
    partyId: row.party_id,
    name: row.candidate_name,
    symbol: row.candidate_symbol || row.party_symbol,
    party: row.party_name,
    manifesto: row.manifesto,
    propaganda: row.propaganda,
  }));

  await Election.updateElection(electionId, {
    approvedPartyIds,
    candidates,
  });
};

const publishResults = async (electionId) => {
  const election = await Election.findById(electionId);
  if (!election) {
    throw Object.assign(new Error('Election not found'), { status: 404 });
  }

  const votes = await Vote.findByElection(electionId);
  const tally = new Map();

  for (const candidate of election.candidates || []) {
    tally.set(String(candidate.id), 0);
  }

  for (const vote of votes) {
    const candidateId = decryptVote(vote.encrypted_vote);
    tally.set(candidateId, (tally.get(candidateId) || 0) + 1);
  }

  const rankedCandidates = (election.candidates || [])
    .map((candidate) => ({
      ...candidate,
      votes: tally.get(String(candidate.id)) || 0,
    }))
    .sort((left, right) => right.votes - left.votes);

  const resultPayload = {
    electionId: election.id,
    title: election.title,
    constituency: {
      id: election.constituency_id,
      name: election.constituency_name,
      state: election.constituency_state,
    },
    totalVotes: votes.length,
    winner: rankedCandidates[0] || null,
    candidates: rankedCandidates,
    declaredAt: new Date().toISOString(),
  };

  const rootHash = buildTree(votes.map((vote) => vote.block_hash));

  if (rootHash) {
    await publishRoot(electionId, rootHash);
  }

  const updatedElection = await Election.updateElection(electionId, {
    status: 'tallied',
    merkleRoot: rootHash,
    resultPayload,
    publishedAt: new Date().toISOString(),
  });

  return { election: updatedElection, resultPayload };
};

router.get('/elections/active', async (_req, res, next) => {
  try {
    const election = await Election.findActive();
    return res.status(200).json({ success: true, data: { election } });
  } catch (error) {
    next(error);
  }
});

router.use(authenticate, authorize('admin'));

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [parties, elections, constituencies, recentResults] = await Promise.all([
      Party.findAll(),
      Election.findAll(),
      Constituency.findAll(),
      Election.findPublishedResults(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        counts: {
          constituencies: constituencies.length,
          parties: parties.length,
          approvedParties: parties.filter((party) => party.status === 'approved').length,
          elections: elections.length,
          activeElections: elections.filter((election) => election.status === 'active').length,
        },
        recentResults: recentResults.slice(0, 5),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/constituencies', async (_req, res, next) => {
  try {
    const constituencies = await Constituency.findAll();
    return res.status(200).json({ success: true, data: { constituencies } });
  } catch (error) {
    next(error);
  }
});

router.get('/parties', async (_req, res, next) => {
  try {
    const parties = await Party.findAll();
    return res.status(200).json({ success: true, data: { parties } });
  } catch (error) {
    next(error);
  }
});

router.patch('/parties/:id/status', async (req, res, next) => {
  try {
    const { status, approvalNotes } = req.body;

    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }

    const party = await Party.updateStatus(req.params.id, status, approvalNotes);
    if (!party) {
      return res.status(404).json({ success: false, error: 'Party not found' });
    }

    await AuditLog.log({
      action: 'PARTY_STATUS_CHANGED',
      actorToken: null,
      electionId: null,
      metadata: { partyId: party.id, status },
    });

    return res.status(200).json({ success: true, data: { party } });
  } catch (error) {
    next(error);
  }
});

router.get('/elections', async (_req, res, next) => {
  try {
    const elections = await Election.findAll();
    return res.status(200).json({ success: true, data: { elections } });
  } catch (error) {
    next(error);
  }
});

router.post('/elections', async (req, res, next) => {
  try {
    const { title, description, constituencyId, startsAt, endsAt, resultDate, partyIds } = req.body;

    if (!title || !constituencyId || !startsAt || !endsAt || !resultDate) {
      return res.status(400).json({ success: false, error: 'Title, constituency, election window, and result date are required' });
    }

    const election = await Election.create({
      title,
      description,
      constituencyId,
      startsAt,
      endsAt,
      resultDate,
      partyIds,
      createdBy: null,
    });

    await AuditLog.log({
      action: 'ELECTION_CREATED',
      actorToken: null,
      electionId: election.id,
      metadata: { constituencyId, invitedPartyCount: (partyIds || []).length },
    });

    return res.status(201).json({ success: true, data: { election } });
  } catch (error) {
    next(error);
  }
});

router.patch('/elections/:id', async (req, res, next) => {
  try {
    const { title, description, startsAt, endsAt, resultDate, status, partyIds } = req.body;

    const election = await Election.findById(req.params.id);
    if (!election) {
      return res.status(404).json({ success: false, error: 'Election not found' });
    }

    const updatedElection = await Election.updateElection(req.params.id, {
      title,
      description,
      startsAt,
      endsAt,
      resultDate,
      status,
      partyIds,
    });

    if (partyIds !== undefined) {
      await refreshElectionCandidates(req.params.id);
    }

    return res.status(200).json({ success: true, data: { election: updatedElection } });
  } catch (error) {
    next(error);
  }
});

router.get('/elections/:id/submissions', async (req, res, next) => {
  try {
    const submissionResult = await pool.query(
      `SELECT s.*,
              p.name AS party_name,
              p.symbol AS party_symbol,
              p.status AS party_registration_status
       FROM party_election_submissions s
       JOIN parties p ON p.id = s.party_id
       WHERE s.election_id = $1
       ORDER BY s.updated_at DESC, s.created_at DESC`,
      [req.params.id]
    );

    return res.status(200).json({ success: true, data: { submissions: submissionResult.rows } });
  } catch (error) {
    next(error);
  }
});

router.patch('/elections/:id/submissions/:submissionId', async (req, res, next) => {
  try {
    const { status, reviewNotes } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid submission status' });
    }

    const result = await pool.query(
      `UPDATE party_election_submissions
       SET status = $3,
           review_notes = $4,
           updated_at = NOW()
       WHERE id = $1 AND election_id = $2
       RETURNING *`,
      [req.params.submissionId, req.params.id, status, reviewNotes || null]
    );

    const submission = result.rows[0];
    if (!submission) {
      return res.status(404).json({ success: false, error: 'Submission not found' });
    }

    await refreshElectionCandidates(req.params.id);

    await AuditLog.log({
      action: 'ELECTION_SUBMISSION_REVIEWED',
      actorToken: null,
      electionId: req.params.id,
      metadata: { submissionId: submission.id, status },
    });

    return res.status(200).json({ success: true, data: { submission } });
  } catch (error) {
    next(error);
  }
});

router.post('/elections/:id/publish-results', async (req, res, next) => {
  try {
    const published = await publishResults(req.params.id);

    await AuditLog.log({
      action: 'RESULTS_PUBLISHED',
      actorToken: null,
      electionId: req.params.id,
      metadata: { totalVotes: published.resultPayload.totalVotes },
    });

    return res.status(200).json({ success: true, data: published });
  } catch (error) {
    next(error);
  }
});

router.get('/elections/:id/blocks', async (req, res, next) => {
  try {
    const votes = await Vote.findByElection(req.params.id);
    return res.status(200).json({
      success: true,
      data: {
        blocks: votes.map((vote) => ({
          id: vote.id,
          blockHash: vote.block_hash,
          previousHash: vote.previous_hash,
          nonce: vote.nonce,
          timestamp: vote.created_at,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/elections/:id/results', async (req, res, next) => {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) {
      return res.status(404).json({ success: false, error: 'Election not found' });
    }

    return res.status(200).json({ success: true, data: { result: election.result_payload } });
  } catch (error) {
    next(error);
  }
});

export default router;
