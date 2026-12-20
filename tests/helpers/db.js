const mongoose = require('mongoose');

async function connectTestDb() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not set. Ensure Jest globalSetup ran.');
  }
  await mongoose.connect(uri);
}

async function clearTestDb() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

async function disconnectTestDb() {
  await mongoose.connection.close();
}

module.exports = { connectTestDb, clearTestDb, disconnectTestDb };
