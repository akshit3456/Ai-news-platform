const jwt = require('jsonwebtoken');
const User = require('../models/User');

function userCanEdit(user) {
  return Boolean(user && (user.role === 'admin' || user.canEdit));
}

async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.userId).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
}

function requireEditor(req, res, next) {
  if (!userCanEdit(req.user)) {
    return res.status(403).json({ message: 'You have read-only access' });
  }
  next();
}

module.exports = { auth, requireAdmin, requireEditor, userCanEdit };
