const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const requireOrg = require('../middleware/requireOrg');
const requireRole = require('../middleware/requireRole');
const { check } = require('express-validator');
const validateRequest = require('../middleware/validateRequest');
const User = require('../models/User');
const Organization = require('../models/Organization');
const Invitation = require('../models/Invitation');
const crypto = require('crypto');
const { logAction } = require('../utils/logger');
const { cacheMiddleware, clearOrgCache } = require('../middleware/cacheMiddleware');

// Apply base middleware
router.use(auth);
router.use(requireOrg);

// @route   GET api/orgs/members
// @desc    Get all active members of the tenant organization
// @access  Private (Admin, Manager)
router.get('/members', requireRole(['Admin', 'Manager']), async (req, res) => {
    try {
        // Find all users containing this organization in their array
        const users = await User.find({ 'organizations.orgId': req.user.orgId })
            .select('-password');

        // Format response to clearly show role
        const members = users.map(u => {
            const orgDetails = u.organizations.find(o => o.orgId.toString() === req.user.orgId);
            return {
                _id: u._id,
                name: u.name,
                email: u.email,
                role: orgDetails ? orgDetails.role : 'Unknown',
                joinedAt: u.createdAt
            };
        });

        res.json(members);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching members' });
    }
});

// @route   POST api/orgs/invite
// @desc    Simulate inviting an existing user to the org
// @access  Private (Admin only)
router.post(
    '/invite',
    requireRole(['Admin']),
    [
        check('email', 'Please include a valid email').isEmail(),
        check('role', 'Invalid role').isIn(['Admin', 'Manager', 'Member'])
    ],
    validateRequest,
    async (req, res) => {
        const { email, role } = req.body;

        try {
            // Find user by email (Optional in formal flow, but keeping to restrict to registered users for now)
            const targetUser = await User.findOne({ email });
            if (targetUser) {
                // Check if already in org
                const isAlreadyMember = targetUser.organizations.some(o => o.orgId.toString() === req.user.orgId);
                if (isAlreadyMember) {
                    return res.status(400).json({ message: 'User is already a member of this organization' });
                }
            }

            // 1. Quota Enforcement: Fetch limits and active count for Organization
            const org = await Organization.findById(req.user.orgId);

            const activeMemberCount = await User.countDocuments({
                'organizations.orgId': req.user.orgId
            });

            if (activeMemberCount >= org.usageLimits.maxMembers) {
                return res.status(403).json({
                    message: `Usage limit exceeded: Your organization has reached the max capacity of ${org.usageLimits.maxMembers} users.`
                });
            }

            // Generate Unique Token
            const rawToken = crypto.randomBytes(20).toString('hex');

            // Hash it for DB storage
            const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

            // Create Invitation Record
            const invitation = new Invitation({
                email,
                organization: req.user.orgId,
                role,
                token: hashedToken,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
                invitedBy: req.user.id
            });

            await invitation.save();

            // Log Activity
            await logAction(
                req.user.orgId,
                req.user.id,
                'USER_INVITED',
                'Organization',
                null,
                { email, role }
            );

            // In a real app, send an email here.
            // For our MVP, we return the raw token back to the frontend to simulate the link.

            // Invalidate Cache for this ORG
            clearOrgCache(req.user.orgId);

            res.json({
                message: `Invitation generated for ${email}!`,
                inviteLink: `http://localhost:5173/invite/${rawToken}`
            });
        } catch (err) {
            console.error(err);
            res.status(500).json({ error: 'Server error processing invite' });
        }
    });

// @route   GET api/orgs/usage
// @desc    Get tenant usage statistics and limits
// @access  Private
router.get('/usage', async (req, res) => {
    try {
        const org = await Organization.findById(req.user.orgId);

        if (!org) {
            return res.status(404).json({ message: 'Organization trace failed' });
        }

        const projectCount = await require('../models/Project').countDocuments({
            organization: req.user.orgId,
            isDeleted: false
        });

        const memberCount = await User.countDocuments({
            'organizations.orgId': req.user.orgId
        });

        res.json({
            usage: {
                projects: projectCount,
                members: memberCount
            },
            limits: {
                maxProjects: org.usageLimits.maxProjects,
                maxMembers: org.usageLimits.maxMembers
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching usage data' });
    }
});

// @route   GET api/orgs/invites
// @desc    Get all pending invites for the tenant
// @access  Private (Admin, Manager)
router.get('/invites', requireRole(['Admin', 'Manager']), async (req, res) => {
    try {
        const invites = await Invitation.find({
            organization: req.user.orgId,
            status: 'pending',
            expiresAt: { $gt: new Date() }
        }).populate('invitedBy', 'name');

        res.json(invites);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching invites' });
    }
});

// @route   DELETE api/orgs/members/:id
// @desc    Remove a member from the organization
// @access  Private (Admin only)
router.delete('/members/:id', requireRole(['Admin']), async (req, res) => {
    try {
        const targetUserId = req.params.id;

        // Prevent self-removal
        if (targetUserId === req.user.id) {
            return res.status(400).json({ message: 'You cannot remove yourself from the organization.' });
        }

        const user = await User.findById(targetUserId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Filter out this organization
        const initialLength = user.organizations.length;
        user.organizations = user.organizations.filter(o => o.orgId.toString() !== req.user.orgId);

        if (user.organizations.length === initialLength) {
            return res.status(400).json({ message: 'User is not a member of your organization.' });
        }

        await user.save();

        // Log Activity
        await logAction(
            req.user.orgId,
            req.user.id,
            'USER_REMOVED',
            'Organization',
            user._id,
            { name: user.name, email: user.email }
        );

        // Invalidate Cache for this ORG
        clearOrgCache(req.user.orgId);

        res.json({ message: `Successfully removed ${user.name} from the organization.` });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error removing user' });
    }
});

// @route   GET api/orgs/activity
// @desc    Get tenant activity logs
// @access  Private (Admin, Manager)
router.get('/activity', requireRole(['Admin', 'Manager']), cacheMiddleware, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const filter = { organization: req.user.orgId };

        const logs = await require('../models/AuditLog').find(filter)
            .populate('performedBy', 'name email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await require('../models/AuditLog').countDocuments(filter);

        res.json({
            data: logs,
            pagination: {
                total,
                page,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching activity logs' });
    }
});

module.exports = router;
