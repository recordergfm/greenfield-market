const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'fake-dev-jwt-secret-change-me';
function authenticate(req, res, next) {
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  try { req.user = jwt.verify(h.slice(7), JWT_SECRET); next(); }
  catch { return res.status(401).json({ error: 'Invalid token' }); }
}
module.exports = { authenticate, JWT_SECRET };
