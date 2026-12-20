const mongoose = require('mongoose');
const app = require('./app');
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/greenfield_market';
async function start() { await mongoose.connect(MONGO_URI); app.listen(PORT, () => console.log(`Listening ${PORT}`)); }
if (require.main === module) start().catch((e) => { console.error(e); process.exit(1); });
module.exports = start;
