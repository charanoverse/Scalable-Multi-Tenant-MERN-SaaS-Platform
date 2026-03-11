const { validationResult } = require('express-validator');

/**
 * Global middleware snippet.
 * Intercepts an express-validator array. If errors exist, it aborts the request
 * and cleanly returns a structured 400 Bad Request to the client.
 */
module.exports = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};
