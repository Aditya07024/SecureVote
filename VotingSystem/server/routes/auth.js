import crypto from 'crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import redis from '../config/redis.js';
import { JWT_REFRESH_SECRET, JWT_SECRET } from '../config/keys.js';
import * as AuditLog from '../models/AuditLog.js';
import Constituency from '../models/Constituency.js';
import * as Party from '../models/Party.js';
import * as User from '../models/User.js';
import { generateOTP, verifyOTP } from '../services/idVerify.js';
import BiometricService from '../services/biometric.js';

const router = express.Router();

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const hashValue = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
const devStore = new Map();

const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;
const mockOtp = process.env.MOCK_OTP || '123456';

const setCache = async (key, payload, ttlSeconds) => {
  try {
    await redis.set(key, JSON.stringify(payload), 'EX', ttlSeconds);
  } catch {
    devStore.set(key, {
      value: JSON.stringify(payload),
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }
};

const getCache = async (key) => {
  try {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  } catch {
    const fallback = devStore.get(key);
    if (!fallback || fallback.expiresAt <= Date.now()) {
      devStore.delete(key);
      return null;
    }

    return JSON.parse(fallback.value);
  }
};

const clearCache = async (key) => {
  try {
    await redis.del(key);
  } catch {
    devStore.delete(key);
  }
};

const issueTokens = (user) => {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    party_id: user.party_id || null,
    constituency_id: user.constituency_id || null,
  };

  return {
    token: jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' }),
    refreshToken: jwt.sign(
      { id: user.id, email: user.email, role: user.role, kind: user.role === 'admin' ? 'env-admin' : 'db-user' },
      JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    ),
  };
};

const validatePartyPayload = (body) => {
  const requiredFields = [
    'partyName',
    'leaderName',
    'leaderEmail',
    'password',
    'logoUrl',
    'slogan',
  ];

  for (const field of requiredFields) {
    if (!body[field]) {
      return `${field} is required`;
    }
  }

  if (!emailRegex.test(body.leaderEmail)) {
    return 'Valid leader email address is required';
  }

  if (!passwordRegex.test(body.password)) {
    return 'Party account password does not meet complexity requirements';
  }

  return null;
};

router.post('/upload/logo', async (req, res, next) => {
  try {
    const { imageData } = req.body;

    if (!imageData) {
      return res.status(400).json({ success: false, error: 'Logo image is required' });
    }

    const match = imageData.match(/^data:image\/([a-z]+);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ success: false, error: 'Invalid image data format' });
    }

    const ext = match[1];
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, 'base64');
    const filename = `${crypto.randomUUID()}.${ext}`;
    const uploadDir = path.join(process.cwd(), 'uploads');

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, buffer);
    const logoUrl = `/uploads/${filename}`;

    return res.status(200).json({
      success: true,
      data: {
        logoUrl,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/register/voter/init', async (req, res, next) => {
  try {
    const { name, email, password, aadhaarNumber } = req.body;

    if (!name || !email || !password || !aadhaarNumber) {
      return res.status(400).json({ success: false, error: 'All fields are required' });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, error: 'Invalid email format' });
    }

    if (!passwordRegex.test(password)) {
      return res.status(400).json({ success: false, error: 'Password does not meet complexity requirements' });
    }

    if (!/^\d{12}$/.test(String(aadhaarNumber))) {
      return res.status(400).json({ success: false, error: 'Aadhaar number must be 12 digits' });
    }

    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({ success: false, error: 'Email already registered' });
    }

    const constituency = await Constituency.findByAadhaarNumber(Number(aadhaarNumber));
    if (!constituency) {
      return res.status(404).json({ success: false, error: 'No constituency mapped for this Aadhaar number' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const aadhaarHash = hashValue(aadhaarNumber);
    const otpResponse = await generateOTP(aadhaarNumber);

    await setCache(`voter-reg:${email.toLowerCase()}`, {
      name,
      email: email.toLowerCase(),
      passwordHash,
      aadhaarHash,
      aadhaarNumber,
      constituencyId: constituency.id,
      referenceId: otpResponse.referenceId,
    }, 600);

    return res.status(200).json({
      success: true,
      data: {
        otpHint: process.env.NODE_ENV === 'production' ? undefined : mockOtp,
        constituency: {
          id: constituency.id,
          name: constituency.name,
          state: constituency.state,
          regionCode: constituency.region_code,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/register/voter/verify', async (req, res, next) => {
  try {
    const { email, otp, fingerprintPattern, photoData } = req.body;

    if (!email || !otp || !fingerprintPattern || !photoData) {
      return res.status(400).json({ success: false, error: 'Email, OTP, fingerprint, and photo are required' });
    }

    const registration = await getCache(`voter-reg:${String(email).toLowerCase()}`);
    if (!registration) {
      return res.status(404).json({ success: false, error: 'Registration session expired' });
    }

    const verification = await verifyOTP(registration.referenceId, otp);
    if (!verification.verified) {
      return res.status(400).json({ success: false, error: 'Invalid OTP' });
    }

    const user = await User.create({
      name: registration.name,
      email: registration.email,
      passwordHash: registration.passwordHash,
      aadhaarHash: registration.aadhaarHash,
      aadhaarNumber: registration.aadhaarNumber,
      constituencyId: registration.constituencyId,
      fingerprintHash: BiometricService.hashFingerprint(fingerprintPattern),
      photoPath: BiometricService.hashPhoto(photoData),
      isBiometricRegistered: true,
      role: 'voter',
    });

    await clearCache(`voter-reg:${String(email).toLowerCase()}`);

    await AuditLog.log({
      action: 'VOTER_REGISTERED',
      actorToken: null,
      electionId: null,
      metadata: { userId: user.id },
    });

    const tokens = issueTokens(user);
    return res.status(201).json({ success: true, data: { ...tokens, user } });
  } catch (error) {
    next(error);
  }
});

router.post('/register/party', async (req, res, next) => {
  try {
    const validationError = validatePartyPayload(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, error: validationError });
    }

    const {
      partyName,
      leaderName,
      leaderEmail,
      password,
      logoUrl,
      slogan,
    } = req.body;

    const existingUser = await User.findByEmail(leaderEmail);
    if (existingUser) {
      return res.status(409).json({ success: false, error: 'Leader email is already in use' });
    }

    const existingParty = (await Party.findAll()).find(
      (party) => party.name.toLowerCase() === String(partyName).toLowerCase()
    );
    if (existingParty) {
      return res.status(409).json({ success: false, error: 'Party name already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: leaderName,
      email: leaderEmail,
      passwordHash,
      aadhaarHash: hashValue(`${leaderEmail}:${partyName}`),
      role: 'party',
    });

    const party = await Party.create({
      name: partyName,
      symbol: 'PENDING',
      description: slogan,
      leaderName,
      leaderEmail,
      createdBy: user.id,
      contactEmail: leaderEmail,
      logoUrl,
      slogan,
    });

    await User.update(user.id, { partyId: party.id });

    await AuditLog.log({
      action: 'PARTY_REGISTERED',
      actorToken: null,
      electionId: null,
      metadata: { partyId: party.id, userId: user.id },
    });

    const sessionUser = { ...user, party_id: party.id };
    const tokens = issueTokens(sessionUser);

    return res.status(201).json({
      success: true,
      data: {
        ...tokens,
        user: sessionUser,
        party,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    if (adminEmail && adminPassword && String(email).toLowerCase() === adminEmail) {
      if (password !== adminPassword) {
        return res.status(401).json({ success: false, error: 'Invalid credentials' });
      }

      const adminUser = {
        id: 'election-commission',
        name: 'Election Commission',
        email: adminEmail,
        role: 'admin',
        party_id: null,
        constituency_id: null,
        is_verified: true,
      };

      const tokens = issueTokens(adminUser);
      return res.status(200).json({ success: true, data: { ...tokens, user: adminUser } });
    }

    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      party_id: user.party_id,
      constituency_id: user.constituency_id,
      is_verified: user.is_verified,
      has_voted: user.has_voted,
      is_biometric_registered: user.is_biometric_registered,
    };

    await AuditLog.log({
      action: 'USER_LOGIN',
      actorToken: null,
      electionId: null,
      metadata: { userId: user.id, role: user.role },
    });

    const tokens = issueTokens(sessionUser);
    return res.status(200).json({ success: true, data: { ...tokens, user: sessionUser } });
  } catch (error) {
    next(error);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ success: false, error: 'Refresh token is required' });
    }

    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);

    if (decoded.kind === 'env-admin') {
      const adminUser = {
        id: 'election-commission',
        name: 'Election Commission',
        email: adminEmail,
        role: 'admin',
        party_id: null,
        constituency_id: null,
      };
      return res.status(200).json({ success: true, data: { token: issueTokens(adminUser).token } });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid refresh token' });
    }

    return res.status(200).json({
      success: true,
      data: {
        token: issueTokens({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          party_id: user.party_id,
          constituency_id: user.constituency_id,
        }).token,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/constituency/:aadhaarNumber', async (req, res, next) => {
  try {
    const { aadhaarNumber } = req.params;

    if (!/^\d{12}$/.test(String(aadhaarNumber))) {
      return res.status(400).json({ success: false, error: 'Invalid Aadhaar number' });
    }

    const constituency = await Constituency.findByAadhaarNumber(Number(aadhaarNumber));
    if (!constituency) {
      return res.status(404).json({ success: false, error: 'Constituency not found' });
    }

    return res.status(200).json({ success: true, data: { constituency } });
  } catch (error) {
    next(error);
  }
});

router.get('/constituency/id/:id', async (req, res, next) => {
  try {
    const constituency = await Constituency.findById(req.params.id);
    if (!constituency) {
      return res.status(404).json({ success: false, error: 'Constituency not found' });
    }

    return res.status(200).json({ success: true, data: { constituency } });
  } catch (error) {
    next(error);
  }
});

export default router;
