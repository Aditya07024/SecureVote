import express from 'express';
import PartyMember from '../models/PartyMember.js';
import * as AuditLog from '../models/AuditLog.js';
import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';

const router = express.Router();

// All routes require authentication and party role
router.use(authenticate);
router.use(authorize('party'));

// GET /api/party-members - Get all members of the user's party
router.get('/', async (req, res, next) => {
  try {
    const members = await PartyMember.findAll(req.user.party_id);
    return res.status(200).json({ success: true, data: { members } });
  } catch (error) {
    next(error);
  }
});

// GET /api/party-members/:id - Get a specific member
router.get('/:id', async (req, res, next) => {
  try {
    const member = await PartyMember.findById(req.params.id);
    if (!member || member.party_id !== req.user.party_id) {
      return res.status(404).json({ success: false, error: 'Member not found' });
    }
    return res.status(200).json({ success: true, data: { member } });
  } catch (error) {
    next(error);
  }
});

// POST /api/party-members - Add a new member
router.post('/', async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      age,
      gender,
      address,
      state,
      district,
      constituencyId,
      role,
      joinDate,
      membershipId,
      aadhaarNumber,
      panNumber,
      voterId,
      photoPath,
      idProofPath,
      previousExperience,
      criminalRecord,
      assetsDeclaration,
      affidavitPath,
      membershipType,
      activeStatus,
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: 'Name is required' });
    }

    const member = await PartyMember.create({
      partyId: req.user.party_id,
      name,
      email,
      phone,
      age,
      gender,
      address,
      state,
      district,
      constituencyId,
      role: role || 'Member',
      joinDate: joinDate || new Date().toISOString().split('T')[0],
      membershipId,
      aadhaarNumber,
      panNumber,
      voterId,
      photoPath,
      idProofPath,
      previousExperience,
      criminalRecord: criminalRecord || false,
      assetsDeclaration,
      affidavitPath,
      membershipType: membershipType || 'Core Member',
      activeStatus: activeStatus || 'Active',
      createdBy: req.user.id,
    });

    await AuditLog.log({
      action: 'PARTY_MEMBER_ADDED',
      actorToken: req.token,
      electionId: null,
      metadata: { memberId: member.id, partyId: req.user.party_id },
    });

    return res.status(201).json({ success: true, data: { member } });
  } catch (error) {
    next(error);
  }
});

// PUT /api/party-members/:id - Update a member
router.put('/:id', async (req, res, next) => {
  try {
    const member = await PartyMember.findById(req.params.id);
    if (!member || member.party_id !== req.user.party_id) {
      return res.status(404).json({ success: false, error: 'Member not found' });
    }

    const updatedMember = await PartyMember.update(req.params.id, req.body);

    await AuditLog.log({
      action: 'PARTY_MEMBER_UPDATED',
      actorToken: req.token,
      electionId: null,
      metadata: { memberId: req.params.id, partyId: req.user.party_id },
    });

    return res.status(200).json({ success: true, data: { member: updatedMember } });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/party-members/:id - Remove a member
router.delete('/:id', async (req, res, next) => {
  try {
    const member = await PartyMember.findById(req.params.id);
    if (!member || member.party_id !== req.user.party_id) {
      return res.status(404).json({ success: false, error: 'Member not found' });
    }

    await PartyMember.remove(req.params.id);

    await AuditLog.log({
      action: 'PARTY_MEMBER_REMOVED',
      actorToken: req.token,
      electionId: null,
      metadata: { memberId: req.params.id, partyId: req.user.party_id },
    });

    return res.status(200).json({ success: true, message: 'Member removed successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;