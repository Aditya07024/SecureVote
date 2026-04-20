import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { JWT_SECRET } from '../config/keys.js';

const generateReceipt = (voteId, blockHash, electionId) => {
  const receiptId = uuidv4();
  const hmac = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${receiptId}${blockHash}`)
    .digest('hex');

  return { receiptId, hmac, voteId, electionId };
};

const verifyReceipt = (receiptId, hmac, blockHash) => {
  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${receiptId}${blockHash}`)
    .digest('hex');

  const expectedBuffer = Buffer.from(expected, 'hex');
  const actualBuffer = Buffer.from(hmac, 'hex');

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
};

export { generateReceipt, verifyReceipt };
