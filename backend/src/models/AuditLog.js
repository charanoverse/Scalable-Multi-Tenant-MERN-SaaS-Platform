const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema(
    {
        organization: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            required: true,
            index: true
        },
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        action: {
            type: String,
            required: true,
            trim: true
        },
        entityType: {
            type: String,
            required: true,
            trim: true
        },
        entityId: {
            type: mongoose.Schema.Types.ObjectId
        },
        details: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        }
    },
    { timestamps: true }
);

// Compound Index: Optimizes chronological tenant log views
AuditLogSchema.index({ organization: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', AuditLogSchema);
