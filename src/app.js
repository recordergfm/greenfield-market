const express = require('express');
const app = express();
app.use(express.json());
app.get('/health', (_req, res) => res.json({ status: 'ok', store: 'Greenfield Market' }));
app.use('/api/users', require('./routes/users'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
module.exports = app;
