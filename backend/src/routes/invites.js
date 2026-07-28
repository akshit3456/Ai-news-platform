const express = require('express');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Invite = require('../models/Invite');
const { auth, requireAdmin } = require('../middleware/auth');
const { sendInviteEmail } = require('../utils/email');

const router = express.Router();

router.use(auth, requireAdmin);

router.get('/', async (_req, res) => {
  const invites = await Invite.find().sort({ createdAt: -1 }).populate('invitedBy', 'name email');
  const collaborators = await User.find({ role: 'collaborator' })
    .select('name email canEdit createdAt')
    .sort({ createdAt: -1 });
  return res.json({ invites, collaborators });
});

router.post(
  '/',
  body('email').isEmail().withMessage('Valid email is required'),
  body('canEdit').optional().isBoolean(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const email = req.body.email.toLowerCase().trim();
    const canEdit = Boolean(req.body.canEdit);
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'A user with this email already exists' });
    }

    const platformUrl = (process.env.CLIENT_URL || 'https://ai-news-platform-alpha.vercel.app').replace(
      /\/$/,
      ''
    );
    const loginUrl = `${platformUrl}/login`;
    const signupUrl = `${platformUrl}/signup`;
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    let invite = await Invite.findOne({ email });
    if (invite) {
      invite.token = token;
      invite.status = 'pending';
      invite.expiresAt = expiresAt;
      invite.invitedBy = req.user._id;
      invite.canEdit = canEdit;
      await invite.save();
    } else {
      invite = await Invite.create({
        email,
        token,
        invitedBy: req.user._id,
        expiresAt,
        canEdit,
      });
    }

    const mail = await sendInviteEmail({
      to: email,
      platformUrl,
      loginUrl,
      signupUrl,
      inviterName: req.user.name,
    });

    return res.status(201).json({
      invite: {
        id: invite._id,
        email: invite.email,
        status: invite.status,
        canEdit: invite.canEdit,
        expiresAt: invite.expiresAt,
      },
      platformUrl,
      loginUrl,
      signupUrl,
      emailed: mail.delivered,
      logged: mail.logged,
    });
  }
);

router.patch(
  '/users/:id',
  body('canEdit').isBoolean(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: 'User not found' });
    if (target.role === 'admin') {
      return res.status(400).json({ message: 'Admin edit access cannot be changed' });
    }

    target.canEdit = Boolean(req.body.canEdit);
    await target.save();
    return res.json({
      user: {
        id: target._id,
        name: target.name,
        email: target.email,
        canEdit: target.canEdit,
      },
    });
  }
);

router.delete('/:id', async (req, res) => {
  const invite = await Invite.findById(req.params.id);
  if (!invite) {
    return res.status(404).json({ message: 'Invite not found' });
  }
  invite.status = 'revoked';
  await invite.save();
  return res.json({ message: 'Invite revoked' });
});

module.exports = router;
