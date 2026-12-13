const path = require('path');
const mongoose = require('mongoose');
const config = require('./env');

let memoryServer = null;
let connectionMode = 'disconnected';

async function connectDB(overrideUri) {
  if (mongoose.connection.readyState === 1) {
    return { mode: connectionMode, uri: mongoose.connection.client?.s?.url || config.mongoUri };
  }

  const targetUri = overrideUri || config.mongoUri;

  // In test mode with no explicit override, use isolated in-memory MongoDB directly
  if (config.isTest && !overrideUri) {
    return startMemoryMongo();
  }

  try {
    await mongoose.connect(targetUri, {
      serverSelectionTimeoutMS: 2500
    });
    connectionMode = 'mongodb';
    return { mode: connectionMode, uri: targetUri };
  } catch (err) {
    if (!config.useMemoryDbFallback) {
      throw err;
    }
    console.warn(
      `[DB] Could not connect to MongoDB at ${targetUri} (${err.message}). Starting mongodb-memory-server fallback...`
    );
    return startMemoryMongo();
  }
}

async function startMemoryMongo() {
  const { MongoMemoryServer } = require('mongodb-memory-server');
  if (!memoryServer) {
    memoryServer = await MongoMemoryServer.create({
      binary: {
        downloadDir: path.resolve(__dirname, '../../.mongodb-binaries')
      },
      instance: {
        dbName: 'taskflow'
      }
    });
  }
  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  connectionMode = 'memory';
  return { mode: connectionMode, uri };
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connectionMode = 'disconnected';
}

function getConnectionMode() {
  return connectionMode;
}

module.exports = {
  connectDB,
  disconnectDB,
  getConnectionMode
};
