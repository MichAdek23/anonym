import { MongoClient } from 'mongodb';

let connection;

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');

  const client = new MongoClient(uri, {
    maxPoolSize: 20,
    maxIdleTimeMS: 60_000,
    serverSelectionTimeoutMS: 8_000,
  });
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || 'manonym');

  // Self-destruction: MongoDB removes each document once its own `expireAt` passes.
  const expiring = [
    'rooms',
    'messages',
    'files',
    'chunks',
    'links',
    'limits',
    'reports',
  ];
  await Promise.all([
    ...expiring.map((name) =>
      db
        .collection(name)
        .createIndex({ expireAt: 1 }, { expireAfterSeconds: 0 }),
    ),
    db.collection('messages').createIndex({ room: 1, seq: 1 }),
    db.collection('files').createIndex({ room: 1 }),
    db.collection('chunks').createIndex({ file: 1, n: 1 }, { unique: true }),
    db.collection('rooms').createIndex({ link: 1 }, { sparse: true }),
  ]);

  return {
    client,
    rooms: db.collection('rooms'),
    messages: db.collection('messages'),
    files: db.collection('files'),
    chunks: db.collection('chunks'),
    links: db.collection('links'),
    limits: db.collection('limits'),
    reports: db.collection('reports'),
    waitlist: db.collection('waitlist'),
  };
}

/** One connection per server instance, reused between requests. */
export function getDb() {
  connection ??= connect().catch((error) => {
    connection = undefined;
    throw error;
  });
  return connection;
}
