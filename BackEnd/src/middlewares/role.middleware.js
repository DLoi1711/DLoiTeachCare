module.exports = (...roles) => {
  return (req, res, next) => {
    const userRole = req.user?.role?.toLowerCase();
    const normalizedRoles = roles.map(r => (typeof r === 'string' ? r.toLowerCase() : r));

    if (!normalizedRoles.includes(userRole)) {
      console.log('[RoleMiddleware] DENIED - role not in allowed list');
      return res.status(403).json({ message: 'Forbidden' });
    }
    next();
  };
};