import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri && process.env.NODE_ENV === "production") {
  // Do not throw at module import: routes should return a controlled configuration error.
}

type MongoCache = { client: MongoClient | null; promise: Promise<MongoClient> | null };
const globalForMongo = globalThis as typeof globalThis & { mongoCache?: MongoCache };
const cache = globalForMongo.mongoCache ?? { client: null, promise: null };
globalForMongo.mongoCache = cache;

export async function getDatabase(): Promise<Db> {
  const connectionString = process.env.MONGODB_URI;
  if (!connectionString) throw new Error("MONGODB_URI is not configured.");

  if (cache.client) return cache.client.db(process.env.MONGODB_DATABASE || "meterwise");

  if (!cache.promise) {
    const client = new MongoClient(connectionString);
    cache.promise = client.connect().then((connected) => {
      cache.client = connected;
      return connected;
    }).catch((error: unknown) => {
      cache.promise = null;
      throw error;
    });
  }

  const client = await cache.promise;
  return client.db(process.env.MONGODB_DATABASE || "meterwise");
}
