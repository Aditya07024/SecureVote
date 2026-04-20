import crypto from 'crypto';
import { updateMerkleRoot } from '../models/Election.js';

const hashPair = (left, right) =>
  crypto.createHash('sha256').update(`${left}${right}`).digest('hex');

const buildTree = (hashes) => {
  if (!Array.isArray(hashes) || hashes.length === 0) {
    return null;
  }

  let level = [...hashes];

  while (level.length > 1) {
    const nextLevel = [];

    for (let index = 0; index < level.length; index += 2) {
      const left = level[index];
      const right = level[index + 1] || left;
      nextLevel.push(hashPair(left, right));
    }

    level = nextLevel;
  }

  return level[0];
};

const getProof = (targetHash, allHashes) => {
  if (!allHashes.includes(targetHash)) {
    return [];
  }

  let index = allHashes.indexOf(targetHash);
  let level = [...allHashes];
  const proof = [];

  while (level.length > 1) {
    const isRightNode = index % 2 === 1;
    const pairIndex = isRightNode ? index - 1 : index + 1;
    const sibling = level[pairIndex] || level[index];

    proof.push({
      position: isRightNode ? 'left' : 'right',
      hash: sibling,
    });

    const nextLevel = [];

    for (let pointer = 0; pointer < level.length; pointer += 2) {
      const left = level[pointer];
      const right = level[pointer + 1] || left;
      nextLevel.push(hashPair(left, right));
    }

    index = Math.floor(index / 2);
    level = nextLevel;
  }

  return proof;
};

const verifyProof = (targetHash, proof, rootHash) => {
  let computed = targetHash;

  for (const step of proof) {
    computed =
      step.position === 'left'
        ? hashPair(step.hash, computed)
        : hashPair(computed, step.hash);
  }

  return computed === rootHash;
};

const publishRoot = async (electionId, rootHash) => {
  await updateMerkleRoot(electionId, rootHash);
  return rootHash;
};

export { buildTree, getProof, publishRoot, verifyProof };
