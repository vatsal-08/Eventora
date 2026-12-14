const mongoose = require('mongoose')
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function connectDatabase() {
  // If we have a cached connection object
  if (cached.conn) {
    const state = mongoose.connection.readyState;
    if (state === 1 || state === 2) {
      return cached.conn;
    }
    cached.promise = null;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGODB_URI, {
      bufferCommands: false,           
      maxPoolSize: 5,        
      serverSelectionTimeoutMS: 5000, 
      socketTimeoutMS: 45000,
    }).then((mongooseInstance) => {
      console.log('MongoDB connected successfully');
      return mongooseInstance;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error('MongoDB connection error:', e);
    throw e;
  }

  return cached.conn;
}

module.exports = {
  connectDatabase,
  state: { get isConnected() { return mongoose.connection.readyState === 1; } }
};