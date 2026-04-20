import express from 'express';
import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';
import Candidate from '../models/Candidate.js';
import Campaign from '../models/Campaign.js';
import * as Party from '../models/Party.js';
import * as User from '../models/User.js';

const router = express.Router();

/**
 * POST /candidate
 * Add a new candidate (party members) - only for party role
 */
router.post('/', authenticate, authorize('party'), async (req, res, next) => {
  try {
    const { constituencyId, name, symbol, description, biography } = req.body;

    if (!constituencyId || !name) {
      return res.status(400).json({ success: false, error: 'Constituency and name are required' });
    }

    const user = await User.findById(req.user.id);
    if (!user || !user.party_id) {
      return res.status(403).json({ success: false, error: 'User must belong to a party' });
    }

    const candidate = await Candidate.create({
      partyId: user.party_id,
      constituencyId,
      name,
      symbol: symbol || '⭐',
      description,
      biography,
      addedBy: req.user.id
    });

    return res.status(201).json({
      success: true,
      data: { candidate }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /candidate/constituency/:constituencyId
 * Get all candidates for a constituency
 */
router.get('/constituency/:constituencyId', async (req, res, next) => {
  try {
    const { constituencyId } = req.params;

    const candidates = await Candidate.findByConstituency(constituencyId);

    return res.status(200).json({
      success: true,
      data: { candidates }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /candidate/party/:partyId
 * Get all candidates registered by a party
 */
router.get('/party/:partyId', authenticate, authorize('party', 'admin'), async (req, res, next) => {
  try {
    const { partyId } = req.params;

    const candidates = await Candidate.findByParty(partyId);

    return res.status(200).json({
      success: true,
      data: { candidates }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /candidate/:id
 * Get candidate details
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const candidate = await Candidate.findById(id);

    if (!candidate) {
      return res.status(404).json({ success: false, error: 'Candidate not found' });
    }

    return res.status(200).json({
      success: true,
      data: { candidate }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /candidate/:id
 * Update candidate details - only for party that added them
 */
router.patch('/:id', authenticate, authorize('party'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { symbol, description, biography } = req.body;

    const candidate = await Candidate.findById(id);
    if (!candidate) {
      return res.status(404).json({ success: false, error: 'Candidate not found' });
    }

    const user = await User.findById(req.user.id);
    if (!user || candidate.party_id !== user.party_id) {
      return res.status(403).json({ success: false, error: 'Unauthorized to edit this candidate' });
    }

    const updated = await Candidate.update(id, { symbol, description, biography });

    return res.status(200).json({
      success: true,
      data: { candidate: updated }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /candidate/:id
 * Delete a candidate - only for party that added them
 */
router.delete('/:id', authenticate, authorize('party'), async (req, res, next) => {
  try {
    const { id } = req.params;

    const candidate = await Candidate.findById(id);
    if (!candidate) {
      return res.status(404).json({ success: false, error: 'Candidate not found' });
    }

    const user = await User.findById(req.user.iid);
    if (!user || candidate.party_id !== user.party_id) {
      return res.status(403).json({ success: false, error: 'Unauthorized to delete this candidate' });
    }

    // Delete associated campaigns
    await Campaign.deleteByCandidate(id);
    
    // Delete candidate
    await Candidate.delete(id);

    return res.status(200).json({
      success: true,
      data: { message: 'Candidate deleted successfully' }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
