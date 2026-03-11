module.exports = function (roles) {
  return function (req, res, next) {
    // Both auth.js and requireOrg.js must run before this
    if (!req.user || !req.user.role) {
      return res.status(401).json({ message: 'User role context missing.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: `Access denied. Requires one of: ${roles.join(', ')}` });
    }

    next();
  };
};
