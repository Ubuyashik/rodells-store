import mongoose from 'mongoose';

const globalCache = globalThis.__rodellsMongoCache || {
  conn: null,
  promise: null,
};
globalThis.__rodellsMongoCache = globalCache;

export async function connectDatabase(uri) {
  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  const mongoUri =
    uri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rodells_store';

  if (!globalCache.promise) {
    mongoose.set('strictQuery', true);
    globalCache.promise = mongoose
      .connect(mongoUri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 10000,
      })
      .then((m) => m.connection)
      .catch((err) => {
        globalCache.promise = null;
        throw err;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}
