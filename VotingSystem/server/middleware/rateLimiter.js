import rateLimit from 'express-rate-limit';

const buildLimiter = (windowMs, max) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ success: false, error: 'Too many requests' });
    },
  });

const authLimiter = buildLimiter(15 * 60 * 1000, 10);
const voteLimiter = buildLimiter(60 * 60 * 1000, 5);
const adminLimiter = buildLimiter(15 * 60 * 1000, 100);
const partyLimiter = buildLimiter(60 * 60 * 1000, 3);

export { adminLimiter, authLimiter, partyLimiter, voteLimiter };
