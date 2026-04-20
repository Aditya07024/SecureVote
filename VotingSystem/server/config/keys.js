const requireEnv = (name) => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required`);
  }

  return value;
};

const JWT_SECRET = requireEnv('JWT_SECRET');
const JWT_REFRESH_SECRET = requireEnv('JWT_REFRESH_SECRET');
const KEY_VERSION = process.env.KEY_VERSION || 'v1';
const aesKeyHex = requireEnv('AES_ENCRYPTION_KEY');
const AES_KEY = Buffer.from(aesKeyHex, 'hex');

if (AES_KEY.length !== 32) {
  throw new Error('AES_ENCRYPTION_KEY must be 64 hex characters representing 32 bytes');
}

export { AES_KEY, JWT_REFRESH_SECRET, JWT_SECRET, KEY_VERSION };
