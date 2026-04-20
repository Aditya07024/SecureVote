import express from 'express';
import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';
import * as Election from '../models/Election.js';
import * as User from '../models/User.js';

const router = express.Router();

router.get('/results/public', async (_req, res, next) => {
  try {
    const elections = await Election.findPublishedResults();
    return res.status(200).json({
      success: true,
      data: {
        results: elections.map((election) => ({
          id: election.id,
          title: election.title,
          constituency: {
            id: election.constituency_id,
            name: election.constituency_name,
            state: election.constituency_state,
          },
          publishedAt: election.published_at,
          result: election.result_payload,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/my-constituency', authenticate, authorize('voter'), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    let constituencyId = user?.constituency_id;

    if (!constituencyId && user?.aadhaar_number) {
      const Constituency = (await import('../models/Constituency.js')).default;
      const constituency = await Constituency.findByAadhaarNumber(user.aadhaar_number);
      if (constituency) {
        constituencyId = constituency.id;
        // Optionally update the user with constituency_id
        await User.update(user.id, { constituencyId });
      }
    }

    if (!constituencyId) {
      return res.status(400).json({ success: false, error: 'User constituency not found' });
    }

    const elections = await Election.findByConstituency(constituencyId);

    return res.status(200).json({ success: true, data: { elections } });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/ballot', authenticate, authorize('voter'), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const election = await Election.findById(req.params.id);

    if (!user?.constituency_id || !election) {
      return res.status(404).json({ success: false, error: 'Election or user constituency not found' });
    }

    if (election.constituency_id !== user.constituency_id) {
      return res.status(403).json({ success: false, error: 'Election not available in your constituency' });
    }

    return res.status(200).json({
      success: true,
      data: {
        election: {
          ...election,
          candidates: election.candidates || [],
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
