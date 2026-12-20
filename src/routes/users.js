const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authenticate, JWT_SECRET } = require('../middleware/auth');
const r = express.Router();
r.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ error: 'Exists' });
    const u = await User.create({ name, email, password, role });
    const token = jwt.sign({ id: u._id, email: u.email, role: u.role }, JWT_SECRET, { expiresIn: '1h' });
    res.status(201).json({ token, user: { id: u._id, name: u.name, email: u.email, role: u.role } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
r.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Missing fields' });
    const u = await User.findOne({ email: email.toLowerCase() });
    if (!u || !(await u.comparePassword(password))) return res.status(401).json({ error: 'Invalid' });
    const token = jwt.sign({ id: u._id, email: u.email, role: u.role }, JWT_SECRET, { expiresIn: '1h' });
    res.json({ token, user: { id: u._id, name: u.name, email: u.email, role: u.role } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
r.get('/me', authenticate, async (req, res) => {
  const u = await User.findById(req.user.id).select('-password');
  if (!u) return res.status(404).json({ error: 'Not found' });
  res.json(u);
});
module.exports = r;
