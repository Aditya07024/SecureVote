import express from 'express';
import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';
import Campaign from '../models/Campaign.js';
import Candidate from '../models/Candidate.js';
import * as User from '../models/User.js';

const router = express.Router();

/**
 * POST /campaign
 * Add campaign content for a candidate
 */
router.post('/', authenticate, authorize('party'), async (req, res, next) => {
  try {
    const { candidateId, title, content, imagePaths } = req.body;

    if (!candidateId || !title) {
      return res.status(400).json({ success: false, error: 'Candidate ID and title are required' });
    }

    const candidate = await Candidate.findById(candidateId);
    if (!candidate) {
      return res.status(404).json({ success: false, error: 'Candidate not found' });
    }

    const user = await User.findById(req.user.id);
    if (!user || candidate.party_id !== user.party_id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    const campaign = await Campaign.create({
      candidateId,
      title,
      content: content || '',
      imagePaths: imagePaths || []
    });

    return res.status(201).json({
      success: true,
      data: { campaign }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /campaign/candidate/:candidateId
 * Get all campaigns for a candidate
 */
router.get('/candidate/:candidateId', async (req, res, next) => {
  try {
    const { candidateId } = req.params;

    const campaigns = await Campaign.findByCandidate(candidateId);

    return res.status(200).json({
      success: true,
      data: { campaigns }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /campaign/party/:partyId
 * Get all campaigns for a party
 */
router.get('/party/:partyId', authenticate, authorize('party', 'admin'), async (req, res, next) => {
  try {
    const { partyId } = req.params;

    const campaigns = await Campaign.findByParty(partyId);

    return res.status(200).json({
      success: true,
      data: { campaigns }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /campaign/:id
 * Get campaign details
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const campaign = await Campaign.findById(id);

    if (!campaign) {
      return res.status(404).json({ success: false, error: 'Campaign not found' });
    }

    return res.status(200).json({
      success: true,
      data: { campaign }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /campaign/:id
 * Update campaign content
 */
router.patch('/:id', authenticate, authorize('party'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, content, imagePaths } = req.body;

    const campaign = await Campaign.findById(id);
    if (!campaign) {
      return res.status(404).json({ success: false, error: 'Campaign not found' });
    }

    // Verify user owns the candidate
    const candidate = await Candidate.findById(campaign.candidate_id);
    const user = await User.findById(req.user.id);
    if (!user || candidate.party_id !== user.party_id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    const updated = await Campaign.update(id, { title, content, imagePaths });

    return res.status(200).json({
      success: true,
      data: { campaign: updated }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /campaign/:id
 * Delete campaign
 */
router.delete('/:id', authenticate, authorize('party'), async (req, res, next) => {
  try {
    const { id } = req.params;

    const campaign = await Campaign.findById(id);
    if (!campaign) {
      return res.status(404).json({ success: false, error: 'Campaign not found' });
    }

    // Verify authorization
    const candidate = await Candidate.findById(campaign.candidate_id);
    const user = await User.findById(req.user.id);
    if (!user || candidate.party_id !== user.party_id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    await Campaign.delete(id);

    return res.status(200).json({
      success: true,
      data: { message: 'Campaign deleted successfully' }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
