import crypto from 'crypto';
import express from 'express';
import { pool } from '../config/db.js';
import redis from '../config/redis.js';
import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';
import * as AuditLog from '../models/AuditLog.js';
import * as Election from '../models/Election.js';
import * as User from '../models/User.js';
import * as Vote from '../models/Vote.js';
import { buildTree, publishRoot } from '../services/merkleTree.js';
import { generateReceipt } from '../services/receipt.js';
import { addBlock, encryptVote } from '../services/voteChain.js';
import BiometricService from '../services/biometric.js';

const router = express.Router();
const devTokenStore = new Map();
const hashValue = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

router.use(authenticate, authorize('voter'));

router.post('/token', async (req, res, next) => {
  try {
    const { electionId } = req.body;
    if (!electionId) {
      return res.status(400).json({ success: false, error: 'Election ID is required' });
    }

    const [user, election] = await Promise.all([
      User.findById(req.user.id),
      Election.findById(electionId),
    ]);

    if (!user || !election) {
      return res.status(404).json({ success: false, error: 'User or election not found' });
    }

    if (election.status !== 'active') {
      return res.status(400).json({ success: false, error: 'Election is not active' });
    }

    if (election.constituency_id !== user.constituency_id) {
      return res.status(403).json({ success: false, error: 'Election not available in your constituency' });
    }

    if (await User.hasVoted(req.user.id, electionId)) {
      return res.status(409).json({ success: false, error: 'You have already voted in this election' });
    }

    const token = crypto.randomUUID();
    const tokenHash = hashValue(token);
    const payload = JSON.stringify({ electionId, userId: req.user.id, issuedAt: Date.now() });

    try {
      await redis.set(`vtoken:${tokenHash}`, payload, 'EX', 3600);
    } catch {
      devTokenStore.set(`vtoken:${tokenHash}`, { value: payload, expiresAt: Date.now() + 3600000 });
    }

    return res.status(200).json({ success: true, data: { token, expiresIn: 3600 } });
  } catch (error) {
    next(error);
  }
});

router.post('/cast-with-biometric', async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { electionId, candidateId, token, fingerprintPattern, photoData } = req.body;
    if (!electionId || !candidateId || !token || !fingerprintPattern || !photoData) {
      return res.status(400).json({ success: false, error: 'Election, candidate, token, fingerprint, and photo are required' });
    }

    const tokenHash = hashValue(token);
    let tokenPayload = null;

    try {
      tokenPayload = await redis.get(`vtoken:${tokenHash}`);
      if (tokenPayload) {
        await redis.del(`vtoken:${tokenHash}`);
      }
    } catch {
      const fallback = devTokenStore.get(`vtoken:${tokenHash}`);
      if (fallback && fallback.expiresAt > Date.now()) {
        tokenPayload = fallback.value;
        devTokenStore.delete(`vtoken:${tokenHash}`);
      }
    }

    if (!tokenPayload) {
      return res.status(401).json({ success: false, error: 'Invalid or expired token' });
    }

    const parsedToken = JSON.parse(tokenPayload);
    if (parsedToken.electionId !== electionId || parsedToken.userId !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Token not valid for this voter or election' });
    }

    await client.query('BEGIN');

    const userResult = await client.query(
      'SELECT * FROM users WHERE id = $1 FOR UPDATE',
      [req.user.id]
    );
    const electionResult = await client.query(
      'SELECT * FROM elections WHERE id = $1 FOR UPDATE',
      [electionId]
    );

    const user = userResult.rows[0];
    const election = electionResult.rows[0];

    if (!user || !election) {
      throw Object.assign(new Error('User or election not found'), { status: 404 });
    }

    if (election.status !== 'active') {
      throw Object.assign(new Error('Election is not active'), { status: 400 });
    }

    if (election.constituency_id !== user.constituency_id) {
      throw Object.assign(new Error('Election not available in your constituency'), { status: 403 });
    }

    if (user.has_voted?.[electionId]) {
      throw Object.assign(new Error('You have already voted in this election'), { status: 409 });
    }

    if (!user.fingerprint_hash || !user.photo_path) {
      throw Object.assign(new Error('Biometric registration required before voting'), { status: 403 });
    }

    const fingerprintValid = BiometricService.verifyFingerprint(fingerprintPattern, user.fingerprint_hash);
    const photoValid = BiometricService.verifyPhoto(photoData, user.photo_path);

    if (!fingerprintValid || !photoValid) {
      throw Object.assign(new Error('Biometric verification failed'), { status: 403 });
    }

    const candidateExists = Array.isArray(election.candidates)
      && election.candidates.some((candidate) => String(candidate.id) === String(candidateId));

    if (!candidateExists) {
      throw Object.assign(new Error('Invalid candidate for this election'), { status: 400 });
    }

    const encryptedVote = encryptVote(candidateId);
    const block = await addBlock(electionId, encryptedVote, tokenHash, client);

    await client.query(
      `UPDATE votes
       SET voter_id = $2,
           constituency_id = $3,
           fingerprint_hash = $4,
           photo_path = $5
       WHERE id = $1`,
      [
        block.id,
        user.id,
        user.constituency_id,
        BiometricService.hashFingerprint(fingerprintPattern),
        BiometricService.hashPhoto(photoData),
      ]
    );

    await client.query('UPDATE elections SET total_votes = total_votes + 1 WHERE id = $1', [electionId]);

    const voteRows = await client.query(
      'SELECT block_hash FROM votes WHERE election_id = $1 ORDER BY created_at ASC',
      [electionId]
    );
    const merkleRoot = buildTree(voteRows.rows.map((row) => row.block_hash));

    if (merkleRoot) {
      await client.query('UPDATE elections SET merkle_root = $2 WHERE id = $1', [electionId, merkleRoot]);
    }

    const receiptData = generateReceipt(block.id, block.block_hash, electionId);
    await client.query('UPDATE votes SET receipt_id = $2 WHERE id = $1', [block.id, receiptData.receiptId]);

    await User.markVoted(req.user.id, electionId, receiptData.receiptId, client);

    await client.query(
      `INSERT INTO audit_logs (action, actor_token, election_id, metadata)
       VALUES ($1, $2, $3, $4)`,
      ['VOTE_CAST_BIOMETRIC', null, electionId, JSON.stringify({ receiptId: receiptData.receiptId })]
    );

    await client.query('COMMIT');
    await publishRoot(electionId, merkleRoot);

    return res.status(200).json({
      success: true,
      data: {
        receiptId: receiptData.receiptId,
        blockHash: block.block_hash,
        merkleRoot,
        timestamp: block.created_at,
      },
    });
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // no-op
    }

    next(error);
  } finally {
    client.release();
  }
});

router.get('/verify/:receiptId', async (req, res, next) => {
  try {
    const vote = await Vote.findByReceipt(req.params.receiptId);
    return res.status(200).json({
      success: true,
      data: vote
        ? {
            found: true,
            blockHash: vote.block_hash,
            timestamp: vote.created_at,
            electionId: vote.election_id,
          }
        : { found: false },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
