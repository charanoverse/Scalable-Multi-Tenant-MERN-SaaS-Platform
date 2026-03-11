const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const Organization = require('../models/Organization');
const { check } = require('express-validator');
const validateRequest = require('../middleware/validateRequest');
const Invitation = require('../models/Invitation');
const { logAction } = require('../utils/logger');
const {generateToken} = require('../utils/generateToken');

// Generate JWT tokens (Access & Refresh)
const generateTokens = (userId, orgId, role) => {
  const payload = {
    user: { id: userId, orgId, role }
  };

  // Short-lived Access Token (15m)
  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '15m' });

  // Long-lived Refresh Token (7d)
  const refreshToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

  return { accessToken, refreshToken };
};

// Utility to set HttpOnly Cookie securely
const setRefreshCookie = (res, token) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
};

// @route   POST api/auth/register
// @desc    Register a user and create their initial organization
// @access  Public
router.post(
  '/register',
  [
    check('name', 'Name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
    check('organizationName', 'Organization Name is required').not().isEmpty(),
  ],
  validateRequest,
  async (req, res) => {
    const { name, email, password, organizationName } = req.body;

    try {
      // 1. Check if user exists
      let user = await User.findOne({ email });
      if (user) {
        return res.status(400).json({ message: 'User already exists' });
      }

      // 2. Create the User (password hashed via pre-save hook)
      user = new User({
        name,
        email,
        password,
      });

      // 3. Create the Organization
      const organization = new Organization({
        name: organizationName,
        owner: user._id,
      });

      await organization.save();

      // 4. Link User to Organization as Admin
      user.organizations = [{
        orgId: organization._id,
        role: 'Admin'
      }];

      await user.save();

      // 5. Generate Dual Tokens
      const { accessToken, refreshToken } = generateTokens(user._id, organization._id, 'Admin');
      setRefreshCookie(res, refreshToken);

      res.status(201).json({ token: accessToken, user: { id: user._id, name: user.name, email: user.email } });

    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

// @route   POST api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post(
  '/login',
  [
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password is required').exists(),
  ],
  validateRequest,
  async (req, res) => {
    const { email, password } = req.body;

    try {
      // 1. Check for user
      let user = await User.findOne({ email });
      if (!user) {
        return res.status(400).json({ message: 'Invalid Credentials' });
      }

      // 2. Check password
      const isMatch = await user.matchPassword(password);
      if (!isMatch) {
        return res.status(400).json({ message: 'Invalid Credentials' });
      }

      // 3. Get primary organization (for MVP, default to first org)
      let primaryOrgId = null;
      let role = null;
      if (user.organizations && user.organizations.length > 0) {
        primaryOrgId = user.organizations[0].orgId;
        role = user.organizations[0].role;
      }

      // 4. Generate Dual Tokens
      const { accessToken, refreshToken } = generateTokens(user._id, primaryOrgId, role);
      setRefreshCookie(res, refreshToken);

      res.json({ token: accessToken, user: { id: user._id, name: user.name, email: user.email } });

    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

// @route   POST api/auth/logout
// @desc    Clear refresh token cookie
// @access  Public
router.post('/logout', (req, res) => {
  res.clearCookie('refreshToken');
  res.json({ message: 'Logged out successfully' });
});

// @route   POST api/auth/refresh
// @desc    Rotate access token using HttpOnly refresh cookie
// @access  Public
router.post('/refresh', (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({ message: 'Refresh token not found' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

    // Generate new short-lived access token ONLY
    const accessToken = jwt.sign(
      { user: decoded.user },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    res.json({ token: accessToken });
  } catch (err) {
    res.clearCookie('refreshToken');
    return res.status(401).json({ message: 'Refresh token expired or invalid' });
  }
});

// @route   GET api/auth/me
// @desc    Get current user profile
// @access  Private
router.get('/me', require('../middleware/auth'), async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password').populate('organizations.orgId', 'name');
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// @route   POST api/auth/accept-invite/:token
// @desc    Consume an invite token, register user, join org
// @access  Public
router.post('/accept-invite/:token', async (req, res) => {
  const { name, password } = req.body;
  const rawToken = req.params.token;

  try {
    // Hash the provided raw token to compare with DB
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Find the invitation
    const invite = await Invitation.findOne({
      token: hashedToken,
      status: 'pending',
      expiresAt: { $gt: new Date() }
    });

    if (!invite) {
      return res.status(400).json({ message: 'Invitation is invalid, expired, or already used.' });
    }

    // Check if user already exists
    let user = await User.findOne({ email: invite.email });

    let token;

    if (user) {
      // User exists, just add the org
      const isAlreadyMember = user.organizations.some(o => o.orgId.toString() === invite.organization.toString());
      if (isAlreadyMember) {
        return res.status(400).json({ message: 'User is already a member of this organization' });
      }

      user.organizations.push({
        orgId: invite.organization,
        role: invite.role
      });
      await user.save();
      token = generateToken(user._id, invite.organization, invite.role);

    } else {
      // New User - Requires Name and Password from req.body
      if (!name || !password) {
        return res.status(400).json({ message: 'Name and Password are required to complete registration.' });
      }

      user = new User({
        name,
        email: invite.email,
        password,
        organizations: [{
          orgId: invite.organization,
          role: invite.role
        }]
      });
      await user.save();
      token = generateToken(user._id, invite.organization, invite.role);
    }

    // Mark Invite as used
    invite.status = 'accepted';
    await invite.save();

    // Log Activity
    await logAction(
      invite.organization,
      user._id,
      'USER_JOINED',
      'Organization',
      user._id,
      { email: user.email, role: invite.role }
    );

    res.status(201).json({
      message: 'Invitation accepted and account verified!',
      token,
      user: { id: user._id, name: user.name, email: user.email }
    });

  } catch (err) {
    console.error('Accept Invite Error:', err);
    res.status(500).json({ error: 'Server error parsing invitation' });
  }
});

module.exports = router;
