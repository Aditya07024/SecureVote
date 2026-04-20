import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/keys.js';

const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;

    return next();
  } catch {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
};

export default authenticate;
