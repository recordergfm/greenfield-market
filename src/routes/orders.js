const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { authenticate } = require('../middleware/auth');
const r = express.Router();
r.post('/', authenticate, async (req, res) => {
  try {
    const qty = Number(req.body.quantity);
    if (!req.body.productId || !Number.isInteger(qty) || qty < 1) return res.status(400).json({ error: 'Bad input' });
    const product = await Product.findOneAndUpdate(
      { _id: req.body.productId, stock: { $gte: qty } },
      { $inc: { stock: -qty } },
      { new: true }
    );
    if (!product) {
      return res.status((await Product.exists({ _id: req.body.productId })) ? 409 : 404).json({ error: 'Stock/Not found' });
    }
    const order = await Order.create({ user: req.user.id, product: product._id, quantity: qty, totalPrice: Number((product.price * qty).toFixed(2)), status: 'confirmed' });
    res.status(201).json(order);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
r.get('/', authenticate, async (req, res) => res.json(await Order.find({ user: req.user.id }).populate('product')));
r.get('/:id', authenticate, async (req, res) => {
  try {
    const o = await Order.findById(req.params.id).populate('product');
    if (!o) return res.status(404).json({ error: 'Not found' });
    if (o.user.toString() !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    res.json(o);
  } catch { res.status(400).json({ error: 'Bad ID' }); }
});
r.post('/:id/cancel', authenticate, async (req, res) => {
  const o = await Order.findOneAndUpdate({ _id: req.params.id, user: req.user.id, status: 'confirmed' }, { $set: { status: 'cancelled' } }, { new: true });
  if (!o) return res.status(404).json({ error: 'Not found' });
  await Product.findByIdAndUpdate(o.product, { $inc: { stock: o.quantity } });
  res.json(o);
});
module.exports = r;
