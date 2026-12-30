# Manonym

**Private conversations. Zero footprint.**

Manonym is an anonymous chat app for Android, iPhone and the web. People open a room, share its code and talk. There are no accounts, and everything in a room is deleted when its time runs out. It is free, with no ads, analytics or trackers.

## What it does

- **Rooms** that delete themselves after 1 to 72 hours, joined by code, link or QR code
- **Personal links** that let strangers start a private conversation with you
- **End-to-end encryption** of messages, reactions, photos and videos
- **Photos and videos** with a gallery picker, camera, cropping and captions
- **Stickers and GIFs** from your own pictures, from chats and, on Android, from your WhatsApp stickers folder
- **Reactions, replies, copy, retry** and sending while offline
- **Export as an image**, with a watermark, for one message or many
- **No screenshots** in the Android and iPhone apps (browsers don't let websites block them)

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

## Put it online

The website and server run together on Vercel; `vercel.json` has the settings.

1. Create a MongoDB Atlas cluster and allow connections from Vercel.
2. Import this repository in Vercel.
3. Add `MONGODB_URI` in the project's environment variables, then deploy.

The phone apps use `https://manonym.buzz` unless `EXPO_PUBLIC_API_URL` is set when they are built. Change `SITE_URL` in `lib/config.ts` to use another domain.

To make invite links open the phone apps, follow [DEEP_LINK_SETUP.md](DEEP_LINK_SETUP.md).
