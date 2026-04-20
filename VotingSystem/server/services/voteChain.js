import crypto from 'crypto';
import { AES_KEY, KEY_VERSION } from '../config/keys.js';
import { query } from '../config/db.js';

class VoteBlock {
  constructor({ electionId, encryptedVote, voterTokenHash, previousHash, nonce, timestamp }) {
    this.electionId = electionId;
    this.encryptedVote = encryptedVote;
    this.voterTokenHash = voterTokenHash;
    this.previousHash = previousHash;
    this.nonce = nonce;
    this.timestamp = timestamp;
  }

  calculateHash() {
    return crypto
      .createHash('sha256')
      .update(
        JSON.stringify({
          electionId: this.electionId,
          encryptedVote: this.encryptedVote,
          voterTokenHash: this.voterTokenHash,
          previousHash: this.previousHash,
          nonce: this.nonce,
          timestamp: this.timestamp,
        })
      )
      .digest('hex');
  }
}

const encryptVote = (candidateId) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', AES_KEY, iv);
  cipher.setAAD(Buffer.from(KEY_VERSION, 'utf8'));

  const encrypted = Buffer.concat([cipher.update(String(candidateId), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
};

const decryptVote = (payload) => {
  const [ivHex, authTagHex, cipherHex] = String(payload).split(':');
  const decipher = crypto.createDecipheriv('aes-256-gcm', AES_KEY, Buffer.from(ivHex, 'hex'));
  decipher.setAAD(Buffer.from(KEY_VERSION, 'utf8'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(cipherHex, 'hex')),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
};

const getLastBlock = async (electionId, db = { query }) => {
  const result = await db.query(
    `SELECT id, election_id, encrypted_vote, voter_token_hash, block_hash, previous_hash, nonce, created_at, receipt_id
     FROM votes
     WHERE election_id = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [electionId]
  );

  return result.rows[0] || null;
};

const addBlock = async (electionId, encryptedVote, voterTokenHash, db = { query }) => {
  const lastBlock = await getLastBlock(electionId, db);
  const previousHash = lastBlock?.block_hash || 'GENESIS';
  const nonce = crypto.randomBytes(16).toString('hex');
  const timestamp = new Date().toISOString();
  const block = new VoteBlock({
    electionId,
    encryptedVote,
    voterTokenHash,
    previousHash,
    nonce,
    timestamp,
  });
  const blockHash = block.calculateHash();

  const result = await db.query(
    `INSERT INTO votes (election_id, encrypted_vote, voter_token_hash, block_hash, previous_hash, nonce, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, election_id, encrypted_vote, voter_token_hash, block_hash, previous_hash, nonce, receipt_id, created_at`,
    [electionId, encryptedVote, voterTokenHash, blockHash, previousHash, nonce, timestamp]
  );

  return result.rows[0];
};

const verifyChain = async (electionId, db = { query }) => {
  const result = await db.query(
    `SELECT id, election_id, encrypted_vote, voter_token_hash, block_hash, previous_hash, nonce, created_at
     FROM votes
     WHERE election_id = $1
     ORDER BY created_at ASC`,
    [electionId]
  );

  const rows = result.rows;

  for (let index = 0; index < rows.length; index += 1) {
    const current = rows[index];
    const expectedPreviousHash = index === 0 ? 'GENESIS' : rows[index - 1].block_hash;

    const block = new VoteBlock({
      electionId: current.election_id,
      encryptedVote: current.encrypted_vote,
      voterTokenHash: current.voter_token_hash,
      previousHash: current.previous_hash,
      nonce: current.nonce,
      timestamp: new Date(current.created_at).toISOString(),
    });

    if (current.previous_hash !== expectedPreviousHash || current.block_hash !== block.calculateHash()) {
      return {
        valid: false,
        totalBlocks: rows.length,
        brokenAt: index + 1,
      };
    }
  }

  return {
    valid: true,
    totalBlocks: rows.length,
    brokenAt: null,
  };
};

export { VoteBlock, addBlock, decryptVote, encryptVote, getLastBlock, verifyChain };
