const AuditLog = require('../models/AuditLog');

const logAction = async (organizationId, userId, action, entityType, entityId = null, details = {}) => {
    try {
        const log = new AuditLog({
            organization: organizationId,
            performedBy: userId,
            action,
            entityType,
            entityId,
            details
        });
        await log.save();
    } catch (error) {
        // We explicitly catch and log this error without throwing it
        // because audit logging should not break the main user flow.
        console.error('Failed to write Audit Log:', error);
    }
};

module.exports = { logAction };
