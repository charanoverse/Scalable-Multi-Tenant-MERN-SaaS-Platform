const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const requireOrg = require('../middleware/requireOrg');
const requireRole = require('../middleware/requireRole');
const { check } = require('express-validator');
const validateRequest = require('../middleware/validateRequest');
const Project = require('../models/Project');
const Organization = require('../models/Organization');
const { logAction } = require('../utils/logger');
const { cacheMiddleware, clearOrgCache } = require('../middleware/cacheMiddleware');

// All project routes require valid user token AND organization context
router.use(auth);
router.use(requireOrg);

// @route   GET api/projects
// @desc    Get all active projects for the current organization
// @access  Private
router.get('/', cacheMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // ENFORCEMENT: Filter queries strictly to the active orgId from JWT 
    // AND ensure the project is not soft-deleted
    const filter = {
      organization: req.user.orgId,
      isDeleted: false
    };

    const projects = await Project.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Project.countDocuments(filter);

    res.json({
      data: projects,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET api/projects/:id
// @desc    Get a specific project
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      organization: req.user.orgId,
      isDeleted: false
    }).populate('createdBy', 'name email');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json(project);
  } catch (err) {
    console.error(err);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Project not found' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST api/projects
// @desc    Create a project within the current organization
// @access  Private (Manager, Admin)
router.post(
  '/',
  requireRole(['Admin', 'Manager']),
  [
    check('name', 'Project name is required').not().isEmpty(),
    check('description', 'Description must be a string').optional().isString()
  ],
  validateRequest,
  async (req, res) => {
    const { name, description } = req.body;

    try {
      // 1. Quota Enforcement: Fetch limits and active count
      const org = await Organization.findById(req.user.orgId);

      const activeProjectCount = await Project.countDocuments({
        organization: req.user.orgId,
        isDeleted: false
      });

      if (activeProjectCount >= org.usageLimits.maxProjects) {
        return res.status(403).json({
          message: `Usage limit exceeded: Your organization has reached the max capacity of ${org.usageLimits.maxProjects} active projects.`
        });
      }

      // 2. ENFORCEMENT: Override any client-provided organization to prevent spoofing
      const newProject = new Project({
        name,
        description,
        organization: req.user.orgId,
        createdBy: req.user.id
      });

      const project = await newProject.save();

      // Log Activity
      await logAction(
        req.user.orgId,
        req.user.id,
        'PROJECT_CREATED',
        'Project',
        project._id,
        { name: project.name }
      );

      // Return populated project to match GET endpoint formatting
      await project.populate('createdBy', 'name email');

      // Invalidate Cache for this ORG
      clearOrgCache(req.user.orgId);

      res.status(201).json(project);

    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  });

// @route   PUT api/projects/:id
// @desc    Update a project
// @access  Private (Manager, Admin)
router.put(
  '/:id',
  requireRole(['Admin', 'Manager']),
  [
    check('name', 'Project name must not be empty').optional().not().isEmpty(),
    check('status', 'Invalid status').optional().isIn(['active', 'archived', 'completed'])
  ],
  validateRequest,
  async (req, res) => {
    const { name, description, status } = req.body;

    try {
      let project = await Project.findOne({
        _id: req.params.id,
        organization: req.user.orgId,
        isDeleted: false
      });

      if (!project) {
        return res.status(404).json({ message: 'Project not found' });
      }

      project.name = name || project.name;
      project.description = description || project.description;
      if (status) project.status = status;

      await project.save();
      await project.populate('createdBy', 'name email');

      // Log Activity
      await logAction(
        req.user.orgId,
        req.user.id,
        'PROJECT_UPDATED',
        'Project',
        project._id,
        { changes: { name, description, status } }
      );

      // Invalidate Cache for this ORG
      clearOrgCache(req.user.orgId);

      res.json(project);
    } catch (err) {
      console.error(err);
      if (err.kind === 'ObjectId') {
        return res.status(404).json({ message: 'Project not found' });
      }
      res.status(500).json({ error: 'Server error' });
    }
  });

// @route   DELETE api/projects/:id
// @desc    Soft delete a project ensuring it belongs to current organization
// @access  Private (Manager, Admin)
router.delete('/:id', requireRole(['Admin', 'Manager']), async (req, res) => {
  try {
    // ENFORCEMENT: Soft delete only. Must match ID and Org ID.
    const project = await Project.findOne({
      _id: req.params.id,
      organization: req.user.orgId,
      isDeleted: false
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found or already deleted' });
    }

    project.isDeleted = true;
    project.deletedAt = Date.now();
    project.deletedBy = req.user.id;

    await project.save();

    // Log Activity
    await logAction(
      req.user.orgId,
      req.user.id,
      'PROJECT_DELETED',
      'Project',
      project._id,
      { name: project.name }
    );

    // Invalidate Cache for this ORG
    clearOrgCache(req.user.orgId);

    res.json({ message: 'Project removed', projectId: req.params.id });
  } catch (err) {
    console.error(err);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Project not found' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
