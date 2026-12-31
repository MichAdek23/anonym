/** Needs a MongoDB replica set: MONGODB_URI=... npm run test:api */
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';

process.env.MONGODB_DB = `manonym_test_${process.pid}`;
const { handle } = await import('./app.mjs');
const { getDb } = await import('./db.mjs');

const hex = (bytes = 16) => randomBytes(bytes).toString('hex');
const person = () => hex(32);

let address = 0;
/** Each test uses its own address so rate limits don't leak between them. */
const nextAddress = () => `10.0.0.${++address}`;

async function call(method, path, { as, body, raw, from = '10.9.9.9' } = {}) {
  const response = await handle(
    new Request(`http://api.test/api${path}`, {
      method,
      headers: { 'x-forwarded-for': from, ...(as && { 'x-member-token': as }) },
      body: raw ?? (body && JSON.stringify(body)),
    }),
  );
  const type = response.headers.get('content-type');
  return {
    status: response.status,
    data:
      type === 'application/json'
        ? await response.json()
        : Buffer.from(await response.arrayBuffer()),
  };
}

async function newRoom(as, from = nextAddress()) {
  const id = hex();
  const { status } = await call('POST', '/rooms', {
    as,
    from,
    body: { id, hours: 24 },
  });
  assert.equal(status, 201);
  return id;
}

const say = (room, as, body = 'c2VjcmV0', extra = {}) =>
  call('POST', `/rooms/${room}/messages`, {
    as,
    body: { id: hex(), body, ...extra },
  });

let db;
before(async () => {
  db = await getDb();
});
after(async () => {
  await db.client.db(process.env.MONGODB_DB).dropDatabase();
  await db.client.close();
});

test('two people exchange messages in order', async () => {
  const [ada, ben] = [person(), person()];
  const room = await newRoom(ada);
  await say(room, ada, 'b25l');
  await say(room, ben, 'dHdv');

  const { data } = await call('GET', `/rooms/${room}/updates`, { as: ben });
  const bySeq = data.messages.sort((a, b) => a.seq - b.seq);
  assert.deepEqual(
    bySeq.map((m) => m.body),
    ['b25l', 'dHdv'],
  );
  assert.notEqual(bySeq[0].sender, bySeq[1].sender);
  assert.equal(data.seq, 2);
  assert.equal(data.room.count, 2);
  assert.ok(
    !JSON.stringify(data).includes(ada),
    'member tokens are never returned',
  );
});

test('a waiting reader is woken by a new message', async () => {
  const ada = person();
  const room = await newRoom(ada);
  const started = Date.now();
  const waiting = call('GET', `/rooms/${room}/updates?since=0&wait=10`, {
    as: ada,
  });
  setTimeout(() => say(room, ada), 300);
  const { data } = await waiting;
  assert.equal(data.messages.length, 1);
  assert.ok(Date.now() - started < 4000);
});

test('concurrent sends all get distinct numbers and none is skipped', async () => {
  const ada = person();
  const room = await newRoom(ada);
  const seen = new Set();
  let cursor = 0;
  let sending = true;
  const reader = (async () => {
    while (sending || seen.size < 25) {
      const { data } = await call(
        'GET',
        `/rooms/${room}/updates?since=${cursor}`,
        { as: ada },
      );
      data.messages.forEach((m) => seen.add(m.id));
      cursor = data.seq;
      await new Promise((r) => setTimeout(r, 5));
      if (!sending && cursor >= 25) break;
    }
  })();
  const sent = await Promise.all(
    Array.from({ length: 25 }, () => say(room, ada)),
  );
  sending = false;
  await reader;
  assert.ok(sent.every((r) => r.status === 201));
  assert.equal(new Set(sent.map((r) => r.data.seq)).size, 25);
  assert.equal(seen.size, 25);
});

test('retrying a send does not duplicate it', async () => {
  const ada = person();
  const room = await newRoom(ada);
  const body = { id: hex(), body: 'aGk' };
  const results = await Promise.all(
    [1, 2, 3].map(() =>
      call('POST', `/rooms/${room}/messages`, { as: ada, body }),
    ),
  );
  assert.ok(results.every((r) => r.data.id === body.id));
  const { data } = await call('GET', `/rooms/${room}/updates`, { as: ada });
  assert.equal(data.messages.length, 1);
  assert.equal(data.room.count, 1);
});

test('reactions reach others, can be removed, and are not unread messages', async () => {
  const [ada, ben] = [person(), person()];
  const room = await newRoom(ada);
  const { data: message } = await say(room, ada);
  const path = `/rooms/${room}/messages/${message.id}/reactions`;

  await call('PUT', path, { as: ben, body: { body: 'aGVhcnQ' } });
  const added = await call('GET', `/rooms/${room}/updates?since=1`, {
    as: ada,
  });
  assert.deepEqual(Object.values(added.data.messages[0].reactions), [
    'aGVhcnQ',
  ]);
  assert.equal(added.data.room.count, 1);

  await call('PUT', path, { as: ben, body: { body: null } });
  const removed = await call(
    'GET',
    `/rooms/${room}/updates?since=${added.data.seq}`,
    { as: ada },
  );
  assert.deepEqual(removed.data.messages[0].reactions, {});
});

test('media round-trips in chunks and is private to the room', async () => {
  const [ada, ben] = [person(), person()];
  const room = await newRoom(ada);
  const other = await newRoom(ben);
  const parts = [randomBytes(2_000_000), randomBytes(1234)];
  const size = parts[0].length + parts[1].length;
  const { data: file } = await call('POST', `/rooms/${room}/files`, {
    as: ada,
    body: { size, chunks: 2 },
  });
  const path = `/rooms/${room}/files/${file.id}`;

  assert.equal(
    (await call('PUT', `${path}/0`, { as: ben, raw: parts[0] })).status,
    404,
  );
  await call('PUT', `${path}/0`, { as: ada, raw: parts[0] });
  assert.equal(
    (await say(room, ada, 'YQ', { files: [file.id] })).status,
    400,
    'incomplete upload',
  );
  await call('PUT', `${path}/0`, { as: ada, raw: parts[0] });
  await call('PUT', `${path}/1`, { as: ada, raw: parts[1] });
  const sent = await say(room, ada, 'YQ', { files: [file.id] });
  assert.deepEqual(sent.data.file, { id: file.id, chunks: 2 });

  for (const n of [0, 1]) {
    const got = await call('GET', `${path}/${n}`, { as: ben });
    assert.ok(got.data.equals(parts[n]));
  }
  assert.equal(
    (await call('GET', `/rooms/${other}/files/${file.id}/0`, { as: ben }))
      .status,
    404,
  );
  assert.equal((await say(other, ben, 'YQ', { files: [file.id] })).status, 400);
});

test('upload limits hold', async () => {
  const ada = person();
  const room = await newRoom(ada);
  const from = nextAddress();
  const files = (size) =>
    call('POST', `/rooms/${room}/files`, {
      as: ada,
      from,
      body: { size, chunks: 1 },
    });
  assert.equal((await files(31 * 1024 * 1024)).status, 413);

  const big = 30 * 1024 * 1024;
  const results = await Promise.all([big, big, big, big, big].map(files));
  assert.equal(
    results.filter((r) => r.status === 201).length,
    3,
    'stays within 100 MB',
  );

  const { data: file } = await files(10);
  const over = await call('PUT', `/rooms/${room}/files/${file.id}/0`, {
    as: ada,
    raw: randomBytes(11),
  });
  assert.equal(over.status, 400);
});

test('a DM is visible only to the visitor and the link owner', async () => {
  const [owner, visitor, stranger] = [person(), person(), person()];
  const link = hex();
  const from = nextAddress();
  await call('POST', '/links', {
    as: owner,
    from,
    body: { id: link, name: null, hours: 24 },
  });
  const room = hex();
  const opened = await call('POST', `/links/${link}/rooms`, {
    as: visitor,
    from,
    body: { id: room },
  });
  assert.equal(opened.status, 201);

  await say(room, visitor);
  assert.equal((await say(room, owner)).status, 201);
  assert.equal((await say(room, stranger)).status, 404);
  assert.equal(
    (await call('GET', `/rooms/${room}/updates`, { as: stranger })).status,
    404,
  );

  const inbox = await call('GET', `/links/${link}/rooms`, { as: owner });
  assert.equal(inbox.data.rooms[0].count, 2);
  assert.equal(
    (await call('GET', `/links/${link}/rooms`, { as: visitor })).status,
    404,
  );

  assert.equal(
    (
      await call('PATCH', `/links/${link}`, {
        as: visitor,
        body: { active: false },
      })
    ).status,
    404,
  );
  await call('PATCH', `/links/${link}`, { as: owner, body: { active: false } });
  const late = await call('POST', `/links/${link}/rooms`, {
    as: stranger,
    from,
    body: { id: hex() },
  });
  assert.equal(late.status, 403);
});

test('typing shows in private chats and ends with the message', async () => {
  const [owner, visitor, stranger] = [person(), person(), person()];
  const link = hex();
  const from = nextAddress();
  await call('POST', '/links', {
    as: owner,
    from,
    body: { id: link, name: null, hours: 24 },
  });
  const room = hex();
  await call('POST', `/links/${link}/rooms`, {
    as: visitor,
    from,
    body: { id: room },
  });
  const type = (as, typing, where = room) =>
    call('PUT', `/rooms/${where}/typing`, { as, body: { typing } });
  const look = (as, query) =>
    call('GET', `/rooms/${room}/updates?${query}`, { as });

  // Someone already waiting hears about it at once, and nobody sees their own.
  const started = Date.now();
  const waiting = look(owner, 'since=0&wait=10&typing=0');
  setTimeout(() => type(visitor, true), 200);
  assert.equal((await waiting).data.typing, true);
  assert.ok(Date.now() - started < 4000);
  assert.equal((await look(visitor, 'since=0')).data.typing, false);

  await type(visitor, false);
  assert.equal((await look(owner, 'since=0')).data.typing, false);

  await type(visitor, true);
  await say(room, visitor);
  const { data } = await look(owner, 'since=0');
  assert.equal(data.messages.length, 1);
  assert.equal(data.typing, false);

  // It runs out by itself when an app closes mid-sentence.
  await db.rooms.updateOne(
    { _id: room },
    { $set: { 'typing.someone': new Date(Date.now() - 1) } },
  );
  assert.equal((await look(owner, 'since=0')).data.typing, false);

  assert.equal((await type(stranger, true)).status, 404);
  const group = await newRoom(owner);
  assert.equal((await type(owner, true, group)).status, 400);
});

test('expired rooms are gone at once, and MongoDB is told to delete everything', async () => {
  const ada = person();
  const room = await newRoom(ada);
  await say(room, ada);
  await db.rooms.updateOne(
    { _id: room },
    { $set: { expireAt: new Date(Date.now() - 1000) } },
  );
  assert.equal((await call('GET', `/rooms/${room}`, { as: ada })).status, 404);
  assert.equal((await say(room, ada)).status, 404);

  for (const name of [
    'rooms',
    'messages',
    'files',
    'chunks',
    'links',
    'limits',
  ]) {
    const indexes = await db[name].indexes();
    assert.ok(
      indexes.some((i) => i.key.expireAt === 1 && i.expireAfterSeconds === 0),
      name,
    );
  }
});

test('bad input is refused', async () => {
  const ada = person();
  const room = await newRoom(ada);
  const from = nextAddress();
  const status = async (...args) => (await call(...args)).status;
  assert.equal(await status('GET', `/rooms/${room}`), 401);
  assert.equal(
    await status('POST', '/rooms', {
      as: ada,
      from,
      body: { id: hex(), hours: 100 },
    }),
    400,
  );
  assert.equal(
    await status('POST', '/rooms', {
      as: ada,
      from,
      body: { id: { $ne: 1 }, hours: 1 },
    }),
    400,
  );
  assert.equal(
    await status('POST', '/rooms', {
      as: ada,
      from,
      body: { id: room, hours: 1 },
    }),
    409,
  );
  assert.equal(
    await status('POST', '/rooms', { as: ada, from, raw: 'nope' }),
    400,
  );
  assert.equal((await say(room, ada, 'plain text!')).status, 400);
  assert.equal((await say(room, ada, 'a'.repeat(30_000))).status, 400);
  assert.equal(await status('DELETE', `/rooms/${room}`, { as: ada }), 405);
  assert.equal(await status('GET', '/nowhere'), 404);
});

test('a report keeps only the message, the reason and the room', async () => {
  const alice = person();
  const room = await newRoom(alice);
  const body = { room, reason: 'spam', kind: 'text', text: 'buy now' };
  assert.equal((await call('POST', '/reports', { body })).status, 201);
  const [saved] = await db.reports.find({ room }).toArray();
  assert.deepEqual(Object.keys(saved).sort(), [
    '_id',
    'createdAt',
    'expireAt',
    'kind',
    'reason',
    'room',
    'text',
  ]);
  for (const bad of [
    { reason: 'x' },
    { room: 'x' },
    { text: 1 },
    { kind: 'x' },
  ])
    assert.equal(
      (await call('POST', '/reports', { body: { ...body, ...bad } })).status,
      400,
    );
  assert.equal(
    (await call('POST', '/reports', { body: { ...body, room: hex() } })).status,
    404,
  );

  // Removing the room closes it for everyone at once.
  await db.rooms.deleteOne({ _id: room });
  assert.equal((await say(room, alice)).status, 404);
});

test('rate limits apply and store no address', async () => {
  const from = '203.0.113.77';
  const room = await newRoom(person());
  const body = { room, reason: 'spam', kind: 'text', text: '' };
  const results = [];
  for (let i = 0; i < 21; i++)
    results.push((await call('POST', '/reports', { from, body })).status);
  assert.deepEqual(results, [...Array(20).fill(201), 429]);
  const stored = JSON.stringify(await db.limits.find().toArray());
  assert.ok(!stored.includes(from));
});
