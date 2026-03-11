const mongoose = require('mongoose');

const OrganizationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  usageLimits: {
    maxProjects: {
      type: Number,
      default: 5,
    },
    maxMembers: {
      type: Number,
      default: 10,
    },
  },
});

module.exports = mongoose.model('Organization', OrganizationSchema);
