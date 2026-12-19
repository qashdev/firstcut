import "server-only";
import { MongoClient, type Db } from "mongodb";
import { getConfig } from "./env";

// Reuse one client across requests. In development, Next.js reloads modules
// on every change, so we keep the client on globalThis to avoid opening a new
// connection each time.
const globalForMongo = globalThis as unknown as {
  firstcutMongo?: Promise<MongoClient>;
};

export function hasDatabase(): boolean {
  return getConfig().mongoUri !== null;
}

export async function getDb(): Promise<Db> {
  const { mongoUri, mongoDb } = getConfig();
  if (!mongoUri) {
    throw new Error("MONGODB_URI is not set. Add it to .env.local or the Vercel project settings.");
  }

  if (!globalForMongo.firstcutMongo) {
    const client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 8000 });
    globalForMongo.firstcutMongo = client.connect().catch((error) => {
      // Forget the failed attempt so the next request can try again.
      globalForMongo.firstcutMongo = undefined;
      throw error;
    });
  }

  const client = await globalForMongo.firstcutMongo;
  const db = client.db(mongoDb);
  await ensureIndexes(db);
  return db;
}

const SEVEN_DAYS = 7 * 24 * 60 * 60;
let indexesReady: Promise<unknown> | null = null;

// Creating an index that already exists is a no-op, so this is safe to run
// once per server start. TTL indexes make MongoDB delete old data by itself.
function ensureIndexes(db: Db): Promise<unknown> {
  if (!indexesReady) {
    indexesReady = Promise.all([
      db.collection("roles").createIndex({ createdAt: 1 }, { expireAfterSeconds: SEVEN_DAYS }),
      db.collection("roles").createIndex({ workspaceId: 1, createdAt: -1 }),
      db.collection("roles").createIndex({ "share.token": 1 }, { sparse: true }),
      db.collection("candidates").createIndex({ createdAt: 1 }, { expireAfterSeconds: SEVEN_DAYS }),
      db.collection("candidates").createIndex({ roleId: 1, workspaceId: 1 }),
      db.collection("candidates").createIndex({ roleId: 1, textHash: 1 }),
      db.collection("aiCache").createIndex({ createdAt: 1 }, { expireAfterSeconds: SEVEN_DAYS }),
      db.collection("usage").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]).catch((error) => {
      indexesReady = null;
      throw error;
    });
  }
  return indexesReady;
}
