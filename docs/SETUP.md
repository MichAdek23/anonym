# Setting up Manonym

How the code is laid out, how to run it and how to put it online.

## How the privacy works

The room code is the only key.

1. The device turns the code into a room ID and an encryption key. The server sees only the ID.
2. Messages and files are encrypted on the device (XChaCha20-Poly1305) before they are sent.
3. Invite links carry the code after `#`, a part of an address that browsers never send to a server.
4. Each device has a different anonymous ID in every room.
5. MongoDB deletes each document when it expires.

The server can still see when messages are sent, their approximate size and which anonymous member sent them. Anyone who has a room's code can read that room. The encryption has not been audited by an outside expert.

## Project layout

| Folder | Contents |
| --- | --- |
| `app/` | Screens (Expo Router) |
| `components/` | Interface parts; the chat is in `components/chat/` |
| `hooks/` | Live room data, media loading, timers |
| `lib/` | Encryption, API client, storage, sending queue, stickers |
| `server/` | API and MongoDB code |
| `api/` | Entry point Vercel runs |

New messages arrive by long polling: the app asks for changes and the server answers as soon as there are some, or after about 20 seconds.

## Run it on your computer

You need Node.js 22.9 or newer and MongoDB running as a replica set. A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works too.

```bash
npm install
```

```bash
cp .env.example .env
```

Start a local MongoDB (skip this with Atlas):

```bash
docker run -d --name manonym-db -p 27017:27017 mongo:8 --replSet rs0
```

```bash
docker exec manonym-db mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]})"
```

Start the server, then the app in a second terminal:

```bash
npm run api
```

```bash
npm run dev
```

The app uses native modules that Expo Go does not include, so use `npm run android` or `npm run ios` for a phone or simulator.

### Checks

```bash
npm run typecheck
```

The API tests need `MONGODB_URI`. They use a separate database and remove it afterwards.

```bash
npm run test:api
```

## Handle reports

People can report a message. Reports are in the `reports` collection for 30 days, with the message text, the reason and the room ID, but nothing about who sent or reported it. To remove a room, delete the document whose `_id` is that room ID from the `rooms` collection. The room closes for everyone at once.

Look at `child_safety` reports first. If one shows child sexual abuse, report it to the police or to [NCMEC](https://report.cybertip.org) before removing the room, and don't copy or share the material. The public rules are at `/legal/child-safety`.

## Put it online

The website and server run together on Vercel; `vercel.json` has the settings.

1. Create a MongoDB Atlas cluster and allow connections from Vercel.
2. Import this repository in Vercel.
3. Add `MONGODB_URI` in the project's environment variables, then deploy.

The phone apps use `https://manonym.buzz` unless `EXPO_PUBLIC_API_URL` is set when they are built. Change `SITE_URL` in `lib/config.ts` to use another domain.

To make invite links open the phone apps, follow [DEEP_LINK_SETUP.md](../DEEP_LINK_SETUP.md).
