module.exports = function (req, res, next) {
  // auth.js middleware must run before this to populate req.user
  if (!req.user) {
    return res.status(401).json({ message: 'User context missing. Ensure auth middleware runs first.' });
  }

  // Check if orgId exists in token payload
  if (!req.user.orgId) {
    return res.status(403).json({ message: 'Organization context missing. Access denied to tenant resources.' });
  }

  next();
};
