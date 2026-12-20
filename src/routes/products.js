const express = require('express');
const Product = require('../models/Product');
const { authenticate } = require('../middleware/auth');
const r = express.Router();
r.get('/', async (_req, res) => res.json(await Product.find().sort({ name: 1 })));
r.get('/:id', async (req, res) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ error: 'Not found' });
    res.json(p);
  } catch { res.status(400).json({ error: 'Bad ID' }); }
});
r.post('/', authenticate, async (req, res) => {
  try {
    const { name, sku, price, stock, category } = req.body;
    if (!name || !sku || price === undefined) return res.status(400).json({ error: 'Missing fields' });
    res.status(201).json(await Product.create({ name, sku, price, stock, category }));
  } catch (e) { res.status(e.code === 11000 ? 409 : 400).json({ error: e.message }); }
});
r.patch('/:id', authenticate, async (req, res) => {
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!p) return res.status(404).json({ error: 'Not found' });
    res.json(p);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
r.delete('/:id', authenticate, async (req, res) => {
  try {
    const p = await Product.findByIdAndDelete(req.params.id);
    if (!p) return res.status(404).json({ error: 'Not found' });
    res.json({ deleted: true, id: p._id });
  } catch { res.status(400).json({ error: 'Bad ID' }); }
});
module.exports = r;
