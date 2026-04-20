import express from 'express';
import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';
import { adminLimiter } from '../middleware/rateLimiter.js';
import * as AuditLog from '../models/AuditLog.js';

const router = express.Router();

router.use(authenticate, authorize('admin'), adminLimiter);

router.get('/logs', async (req, res, next) => {
  try {
    const { electionId, limit = '50', offset = '0' } = req.query;
    const parsedLimit = Number(limit);
    const parsedOffset = Number(offset);

    const logs = electionId
      ? await AuditLog.findByElection(electionId, parsedLimit, parsedOffset)
      : await AuditLog.findAll(parsedLimit, parsedOffset);

    return res.status(200).json({
      success: true,
      data: {
        logs,
        limit: parsedLimit,
        offset: parsedOffset,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
