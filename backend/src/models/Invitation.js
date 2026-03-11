const mongoose = require('mongoose');

const InvitationSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },
        organization: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            required: true,
            index: true
        },
        role: {
            type: String,
            enum: ['Admin', 'Manager', 'Member'],
            default: 'Member'
        },
        token: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        status: {
            type: String,
            enum: ['pending', 'accepted', 'expired'],
            default: 'pending'
        },
        expiresAt: {
            type: Date,
            required: true
        },
        invitedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model('Invitation', InvitationSchema);
