/**
 * The Manonym API.
 *
 * The server is deliberately blind: room codes, encryption keys, message text, captions,
 * reactions and media never reach it unencrypted. It stores ciphertext, puts it in order and
 * deletes it on time.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { getDb } from './db.mjs';
import {
  CORS,
  HttpError,
  invalid,
  json,
  readBytes,
  readJson,
} from './http.mjs';
import { limit } from './limits.mjs';

const HOUR = 60 * 60 * 1000;
const MAX_HOURS = 72;
const MAX_BODY = 24 * 1024;
const MAX_CHUNK = 3 * 1024 * 1024;
const MAX_FILE = 30 * 1024 * 1024;
const MAX_ROOM_MEDIA = 100 * 1024 * 1024;
const MAX_FILES_PER_MESSAGE = 1;
const PAGE = 500;
const MAX_WAIT = 20_000;
const POLL_EVERY = 800;
const TYPING_FOR = 7000;
const MAX_REACTORS = 200;

const ID = /^[0-9a-f]{32}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isDuplicate = (error) => error?.code === 11000;
const live = () => ({ expireAt: { $gt: new Date() } });

const hashToken = (token) =>
  createHash('sha256').update(token).digest('hex').slice(0, 32);

const same = (a, b) =>
  typeof a === 'string' &&
  typeof b === 'string' &&
  a.length === b.length &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));

function member(request) {
  const token = request.headers.get('x-member-token') || '';
  if (!TOKEN.test(token))
    throw new HttpError(401, 'no_token', 'Missing member token.');
  return hashToken(token);
}

function id(value, name = 'id') {
  if (typeof value !== 'string' || !ID.test(value))
    throw invalid(`Invalid ${name}.`);
  return value;
}

function sealed(value, max = MAX_BODY) {
  if (
    typeof value !== 'string' ||
    value.length > max ||
    !BASE64URL.test(value)
  ) {
    throw invalid('Invalid encrypted content.');
  }
  return value;
}

function hours(value) {
  if (!Number.isInteger(value) || value < 1 || value > MAX_HOURS) {
    throw invalid(`Choose between 1 and ${MAX_HOURS} hours.`);
  }
  return value;
}

const notFound = (what) =>
  new HttpError(404, 'not_found', `${what} not found or expired.`);

const showRoom = (room) => ({
  id: room._id,
  kind: room.kind,
  seq: room.seq,
  count: room.count,
  link: room.link ?? null,
  creator: room.creator,
  createdAt: room.createdAt,
  expiresAt: room.expireAt,
});

const showMessage = (message) => ({
  id: message.id,
  seq: message.seq,
  place: message.place,
  sender: message.sender,
  body: message.body,
  file: message.file ?? null,
  reactions: message.reactions ?? {},
  createdAt: message.createdAt,
});

const showLink = (link) => ({
  id: link._id,
  name: link.name,
  hours: link.hours,
  active: link.active,
  createdAt: link.createdAt,
  expiresAt: link.expireAt,
});

/** Group rooms open to anyone holding the room id; DMs only to their two participants. */
async function openRoom(db, roomId, who) {
  const room = await db.rooms.findOne({ _id: id(roomId, 'room'), ...live() });
  if (!room) throw notFound('Room');
  if (
    room.kind === 'dm' &&
    !same(room.creator, who) &&
    !same(room.owner, who)
  ) {
    throw notFound('Room');
  }
  return room;
}

/**
 * Takes the room's next sequence number and applies the change in one transaction. Readers
 * therefore never see a number whose change is still missing, and can't skip one.
 */
async function inOrder(db, room, change, { counts = false, author } = {}) {
  const session = db.client.startSession();
  try {
    return await session.withTransaction(async () => {
      const updated = await db.rooms.findOneAndUpdate(
        { _id: room._id, ...live() },
        {
          $inc: { seq: 1, ...(counts && { count: 1 }) },
          // Whoever just wrote is no longer typing.
          ...(author && { $unset: { [`typing.${author}`]: '' } }),
        },
        { session, returnDocument: 'after' },
      );
      if (!updated) throw notFound('Room');
      return change(updated.seq, session, updated.count);
    });
  } finally {
    await session.endSession();
  }
}

const routes = [];
const route = (method, path, handler) =>
  routes.push({ method, parts: path.split('/').filter(Boolean), handler });

route('GET', '/health', async ({ db }) => {
  await db.rooms.findOne({ _id: 'health' });
  return json({ ok: true });
});

/* ---------- Rooms ---------- */

route('POST', '/rooms', async ({ db, request }) => {
  const who = member(request);
  await limit(db, request, 'room', 30, 3600);
  const input = await readJson(request);
  const now = Date.now();
  const room = {
    _id: id(input.id, 'room'),
    kind: 'group',
    creator: who,
    seq: 0,
    count: 0,
    createdAt: new Date(now),
    expireAt: new Date(now + hours(input.hours) * HOUR),
  };
  try {
    await db.rooms.insertOne(room);
  } catch (error) {
    if (isDuplicate(error))
      throw new HttpError(409, 'exists', 'That room already exists.');
    throw error;
  }
  return json(showRoom(room), 201);
});

route('GET', '/rooms/:room', async ({ db, request, params }) => {
  await limit(db, request, 'look', 240, 60);
  return json(showRoom(await openRoom(db, params.room, member(request))));
});

const othersTyping = (room, who) =>
  Object.entries(room.typing ?? {}).some(
    ([sender, until]) => sender !== who && until > new Date(),
  );

/** Private chats only: says that the caller is writing, or has stopped. */
route('PUT', '/rooms/:room/typing', async ({ db, request, params }) => {
  const who = member(request);
  await limit(db, request, 'typing', 60, 60);
  const { typing } = await readJson(request);
  const room = await openRoom(db, params.room, who);
  if (room.kind !== 'dm') throw invalid('Only private chats show typing.');
  const field = `typing.${who}`;
  await db.rooms.updateOne(
    { _id: room._id },
    typing === true
      ? { $set: { [field]: new Date(Date.now() + TYPING_FOR) } }
      : { $unset: { [field]: '' } },
  );
  return json({ ok: true });
});

/**
 * Everything that changed after `since`. With `wait`, holds the request open until something
 * does. `typing` (1 or 0) is what the caller currently shows; a change of that counts too.
 */
route('GET', '/rooms/:room/updates', async ({ db, request, params, query }) => {
  const who = member(request);
  const since = Math.max(
    0,
    Number.parseInt(query.get('since') ?? '0', 10) || 0,
  );
  const wait = Math.min(
    MAX_WAIT,
    Math.max(0, Number(query.get('wait')) * 1000 || 0),
  );
  const deadline = Date.now() + wait;
  const shown = query.get('typing');
  const typingChanged = (room) =>
    shown !== null && othersTyping(room, who) !== (shown === '1');

  let room = await openRoom(db, params.room, who);
  while (
    room.seq <= since &&
    !typingChanged(room) &&
    Date.now() < deadline &&
    !request.signal?.aborted
  ) {
    await sleep(Math.min(POLL_EVERY, Math.max(1, deadline - Date.now())));
    room = await db.rooms.findOne({ _id: room._id, ...live() });
    if (!room) throw notFound('Room');
  }

  if (room.seq <= since)
    return json({
      room: showRoom(room),
      messages: [],
      seq: since,
      typing: othersTyping(room, who),
    });

  // A first load wants the newest page; catching up wants the oldest changes first.
  const first = since === 0;
  const messages = await db.messages
    .find({ room: room._id, seq: { $gt: since }, ...live() })
    .sort({ seq: first ? -1 : 1 })
    .limit(PAGE)
    .toArray();
  const more = !first && messages.length === PAGE;

  return json({
    room: showRoom(room),
    messages: messages.map(showMessage),
    seq: more ? messages.at(-1).seq : room.seq,
    typing: othersTyping(room, who),
  });
});

/* ---------- Messages ---------- */

route('POST', '/rooms/:room/messages', async ({ db, request, params }) => {
  const who = member(request);
  await limit(db, request, 'message', 120, 60);
  const input = await readJson(request);
  const messageId = id(input.id, 'message');
  const body = sealed(input.body);
  const files = input.files ?? [];
  if (!Array.isArray(files) || files.length > MAX_FILES_PER_MESSAGE)
    throw invalid('Invalid files.');

  const room = await openRoom(db, params.room, who);
  const key = `${room._id}:${messageId}`;

  // Retrying a send that did get through returns the original instead of a duplicate.
  const existing = async () => {
    const message = await db.messages.findOne({ _id: key });
    if (!message) return null;
    if (!same(message.sender, who)) throw invalid('Invalid message.');
    return json(showMessage(message));
  };
  const earlier = await existing();
  if (earlier) return earlier;

  let file = null;
  if (files.length) {
    const doc = await db.files.findOne({
      _id: id(files[0], 'file'),
      room: room._id,
    });
    if (!doc || !same(doc.owner, who)) throw invalid('Unknown file.');
    const stored = await db.chunks.countDocuments({ file: doc._id });
    if (stored !== doc.chunks) throw invalid('The upload is not complete.');
    file = { id: doc._id, chunks: doc.chunks };
  }

  try {
    const message = await inOrder(
      db,
      room,
      async (seq, session, place) => {
        const doc = {
          _id: key,
          id: messageId,
          room: room._id,
          seq,
          place, // its position in the room; `seq` also moves on when reactions change
          sender: who,
          body,
          file,
          reactions: {},
          createdAt: new Date(),
          expireAt: room.expireAt,
        };
        await db.messages.insertOne(doc, { session });
        return doc;
      },
      { counts: true, author: who },
    );
    return json(showMessage(message), 201);
  } catch (error) {
    if (isDuplicate(error)) return (await existing()) ?? json({}, 409);
    throw error;
  }
});

/** Replaces the caller's own reactions on a message. `body` is null when none are left. */
route(
  'PUT',
  '/rooms/:room/messages/:message/reactions',
  async ({ db, request, params }) => {
    const who = member(request);
    await limit(db, request, 'reaction', 120, 60);
    const input = await readJson(request);
    const body = input.body === null ? null : sealed(input.body, 1024);
    const room = await openRoom(db, params.room, who);
    const key = `${room._id}:${id(params.message, 'message')}`;

    const message = await inOrder(db, room, async (seq, session) => {
      const current = await db.messages.findOne(
        { _id: key, ...live() },
        { session },
      );
      if (!current) throw notFound('Message');
      const field = `reactions.${who}`;
      if (
        body &&
        !current.reactions[who] &&
        Object.keys(current.reactions).length >= MAX_REACTORS
      ) {
        throw invalid('Too many reactions on this message.');
      }
      return db.messages.findOneAndUpdate(
        { _id: key },
        body
          ? { $set: { seq, [field]: body } }
          : { $set: { seq }, $unset: { [field]: '' } },
        { session, returnDocument: 'after' },
      );
    });
    return json(showMessage(message));
  },
);

/* ---------- Encrypted media ---------- */

route('POST', '/rooms/:room/files', async ({ db, request, params }) => {
  const who = member(request);
  await limit(db, request, 'file', 60, 600);
  const { size, chunks } = await readJson(request);
  if (!Number.isInteger(size) || size < 1) throw invalid('Invalid size.');
  if (size > MAX_FILE)
    throw new HttpError(413, 'too_large', 'That file is too large.');
  if (!Number.isInteger(chunks) || chunks < 1 || chunks > 64)
    throw invalid('Invalid chunks.');
  const room = await openRoom(db, params.room, who);

  // Reserving the space on the room itself keeps simultaneous uploads within the cap.
  const reserved = await db.rooms.updateOne(
    {
      _id: room._id,
      $or: [{ media: null }, { media: { $lte: MAX_ROOM_MEDIA - size } }],
    },
    { $inc: { media: size } },
  );
  if (!reserved.matchedCount) {
    throw new HttpError(
      413,
      'room_full',
      'This room has reached its media limit.',
    );
  }

  const file = {
    _id: randomBytes(16).toString('hex'),
    room: room._id,
    owner: who,
    size,
    chunks,
    stored: 0,
    expireAt: room.expireAt,
  };
  await db.files.insertOne(file);
  return json({ id: file._id }, 201);
});

function chunkNumber(value, file) {
  const n = /^\d{1,2}$/.test(value) ? Number(value) : -1;
  if (n < 0 || n >= file.chunks) throw invalid('Invalid chunk.');
  return n;
}

async function openFile(db, params, who) {
  const room = await openRoom(db, params.room, who);
  const file = await db.files.findOne({
    _id: id(params.file, 'file'),
    room: room._id,
  });
  if (!file) throw notFound('File');
  return file;
}

route('PUT', '/rooms/:room/files/:file/:n', async ({ db, request, params }) => {
  const who = member(request);
  await limit(db, request, 'chunk', 600, 600);
  const file = await openFile(db, params, who);
  if (!same(file.owner, who)) throw notFound('File');
  const n = chunkNumber(params.n, file);
  const data = await readBytes(request, MAX_CHUNK);
  if (!data.length) throw invalid('Empty chunk.');

  if (
    await db.chunks.findOne({ file: file._id, n }, { projection: { _id: 1 } })
  ) {
    return json({ ok: true });
  }
  const reserved = await db.files.updateOne(
    { _id: file._id, stored: { $lte: file.size - data.length } },
    { $inc: { stored: data.length } },
  );
  if (!reserved.matchedCount) throw invalid('More data than announced.');
  try {
    await db.chunks.insertOne({
      file: file._id,
      n,
      data,
      expireAt: file.expireAt,
    });
  } catch (error) {
    if (!isDuplicate(error)) throw error;
  }
  return json({ ok: true }, 201);
});

route('GET', '/rooms/:room/files/:file/:n', async ({ db, request, params }) => {
  const file = await openFile(db, params, member(request));
  const chunk = await db.chunks.findOne({
    file: file._id,
    n: chunkNumber(params.n, file),
  });
  if (!chunk) throw notFound('File');
  return new Response(chunk.data.buffer, {
    headers: {
      'content-type': 'application/octet-stream',
      'cache-control': 'no-store',
      ...CORS,
    },
  });
});

/* ---------- DM links ---------- */

async function openLink(db, linkId) {
  const link = await db.links.findOne({ _id: id(linkId, 'link'), ...live() });
  if (!link) throw notFound('Link');
  return link;
}

async function ownLink(db, linkId, who) {
  const link = await openLink(db, linkId);
  if (!same(link.owner, who)) throw notFound('Link');
  return link;
}

route('POST', '/links', async ({ db, request }) => {
  const who = member(request);
  await limit(db, request, 'link', 20, 3600);
  const input = await readJson(request);
  const now = Date.now();
  const link = {
    _id: id(input.id, 'link'),
    owner: who,
    name: input.name === null ? null : sealed(input.name, 1024),
    hours: hours(input.hours),
    active: true,
    createdAt: new Date(now),
    expireAt: new Date(now + input.hours * HOUR),
  };
  try {
    await db.links.insertOne(link);
  } catch (error) {
    if (isDuplicate(error))
      throw new HttpError(409, 'exists', 'That link already exists.');
    throw error;
  }
  return json(showLink(link), 201);
});

route('GET', '/links/:link', async ({ db, request, params }) => {
  await limit(db, request, 'look', 240, 60);
  return json(showLink(await openLink(db, params.link)));
});

route('PATCH', '/links/:link', async ({ db, request, params }) => {
  const link = await ownLink(db, params.link, member(request));
  const { active } = await readJson(request);
  if (typeof active !== 'boolean') throw invalid('Invalid state.');
  await db.links.updateOne({ _id: link._id }, { $set: { active } });
  return json(showLink({ ...link, active }));
});

route('GET', '/links/:link/rooms', async ({ db, request, params }) => {
  const link = await ownLink(db, params.link, member(request));
  const rooms = await db.rooms
    .find({ link: link._id, ...live() })
    .sort({ createdAt: -1 })
    .limit(200)
    .toArray();
  return json({ link: showLink(link), rooms: rooms.map(showRoom) });
});

/** A visitor opens a private conversation with the link's owner. */
route('POST', '/links/:link/rooms', async ({ db, request, params }) => {
  const who = member(request);
  await limit(db, request, 'room', 30, 3600);
  const input = await readJson(request);
  const link = await openLink(db, params.link);
  if (!link.active)
    throw new HttpError(403, 'paused', 'This link is not taking new chats.');
  const now = Date.now();
  const room = {
    _id: id(input.id, 'room'),
    kind: 'dm',
    link: link._id,
    owner: link.owner,
    creator: who,
    seq: 0,
    count: 0,
    createdAt: new Date(now),
    expireAt: new Date(now + link.hours * HOUR),
  };
  // The owner needs the link to reach the conversation, so neither may outlive the other.
  if (room.expireAt > link.expireAt) room.expireAt = link.expireAt;
  try {
    await db.rooms.insertOne(room);
  } catch (error) {
    if (isDuplicate(error))
      throw new HttpError(409, 'exists', 'That chat already exists.');
    throw error;
  }
  return json(showRoom(room), 201);
});

/* ---------- Reports ---------- */

const REASONS = [
  'harassment',
  'child_safety',
  'sexual',
  'violence',
  'illegal',
  'spam',
];
const KINDS = ['text', 'image', 'video', 'audio', 'sticker'];
const REPORT_DAYS = 30;

/**
 * Holds only what the person chose to send. Neither the reporter nor the writer is stored.
 * To remove a reported room, delete the document with that `room` as `_id` from `rooms`.
 */
route('POST', '/reports', async ({ db, request }) => {
  await limit(db, request, 'report', 20, 3600);
  const input = await readJson(request);
  const room = id(input.room, 'room');
  if (!REASONS.includes(input.reason)) throw invalid('Choose a reason.');
  if (!KINDS.includes(input.kind)) throw invalid('Invalid message type.');
  if (typeof input.text !== 'string') throw invalid('Invalid message.');
  if (!(await db.rooms.findOne({ _id: room, ...live() })))
    throw notFound('Room');
  await db.reports.insertOne({
    room,
    reason: input.reason,
    kind: input.kind,
    text: input.text.slice(0, 5000),
    createdAt: new Date(),
    expireAt: new Date(Date.now() + REPORT_DAYS * 24 * HOUR),
  });
  return json({ ok: true }, 201);
});

/* ---------- Dispatch ---------- */

function match(method, path) {
  const parts = path.split('/').filter(Boolean);
  let pathExists = false;
  for (const candidate of routes) {
    if (candidate.parts.length !== parts.length) continue;
    const params = {};
    const fits = candidate.parts.every((part, i) => {
      if (!part.startsWith(':')) return part === parts[i];
      params[part.slice(1)] = parts[i];
      return true;
    });
    if (!fits) continue;
    pathExists = true;
    if (candidate.method === method)
      return { handler: candidate.handler, params };
  }
  if (pathExists) throw new HttpError(405, 'method', 'Method not allowed.');
  throw new HttpError(404, 'no_route', 'Not found.');
}

export async function handle(request) {
  if (request.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: CORS });
  try {
    const url = new URL(request.url);
    // vercel.json rewrites /api/anything to this one function and passes the path along.
    const path =
      url.searchParams.get('__path') ??
      url.pathname.replace(/^\/api(?=\/|$)/, '');
    const { handler, params } = match(request.method, path);
    return await handler({
      db: await getDb(),
      request,
      params,
      query: url.searchParams,
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.code, message: error.message }, error.status);
    }
    console.error('API error:', error?.message);
    return json(
      { error: 'server', message: 'Something went wrong. Please try again.' },
      500,
    );
  }
}
