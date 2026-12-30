import { createHash, randomBytes } from 'node:crypto';
import { HttpError } from './http.mjs';

const DAY = 24 * 60 * 60 * 1000;
let cachedSalt = { day: '', value: '' };

/** A random salt that is thrown away daily, so stored counters can't be traced to an IP later. */
async function dailySalt(db) {
  const day = new Date().toISOString().slice(0, 10);
  if (cachedSalt.day === day) return cachedSalt.value;

  const doc = await db.limits.findOneAndUpdate(
    { _id: `salt:${day}` },
    {
      $setOnInsert: {
        value: randomBytes(32).toString('hex'),
        expireAt: new Date(Date.now() + 2 * DAY),
      },
    },
    { upsert: true, returnDocument: 'after' },
  );
  cachedSalt = { day, value: doc.value };
  return doc.value;
}

function clientAddress(request) {
  // Vercel sets this header itself and overwrites anything the caller sends.
  const forwarded = request.headers.get('x-forwarded-for') || '';
  return forwarded.split(',')[0].trim() || 'local';
}

export async function limit(db, request, action, max, windowSeconds) {
  const salt = await dailySalt(db);
  const who = createHash('sha256')
    .update(`${salt}:${clientAddress(request)}`)
    .digest('hex')
    .slice(0, 24);
  const window = Math.floor(Date.now() / (windowSeconds * 1000));

  const doc = await db.limits.findOneAndUpdate(
    { _id: `${action}:${who}:${window}` },
    {
      $inc: { count: 1 },
      $setOnInsert: { expireAt: new Date((window + 2) * windowSeconds * 1000) },
    },
    { upsert: true, returnDocument: 'after' },
  );
  if (doc.count > max) {
    throw new HttpError(
      429,
      'slow_down',
      'Too many requests. Please wait a moment.',
    );
  }
}
