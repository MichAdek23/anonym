# Manonym

so here is the story.

i wanted a place where people can just talk. no sign up, no phone number, no email, nobody asking who you are. you open a room, you share the code, you talk, and when the time is up everything is gone. that is the whole idea.

the first version worked, but it had premium, it had ads, and it depended on a lot of other platforms. for an app about privacy that did not sit right with me. so i scrapped all of that and rebuilt it properly. no premium, no freemium, no ads. everything is free and open.

## what you can do with it

- open a room for 1 hour or up to 3 days, and after that it deletes itself
- invite people with a code, a link or a QR code
- share your own link and let people message you without you knowing who they are
- send photos, videos, GIFs and stickers. on android you can even bring your whatsapp stickers
- block someone or report a message, and nobody will know it was you
- send voice notes, and your voice is changed before anybody hears it
- in a private chat you see when the other person is typing
- react, reply, and keep typing when your network is bad. it sends when you are back
- export a chat as a picture, with the manonym watermark on it like tiktok does
- no screenshots inside the android and iphone apps. browsers do not let me block that one, so on the website it is not possible

it is for adults, 18 and above.

## how is it private

the room code is the key. your phone uses it to lock every message, photo and video before they leave, and the code itself never reaches the server. so even me, i cannot read your chats.

two honest things though. anybody who has the code can read the room, so share it with people you trust. and no security expert has audited it yet, so if you are one, please look.

## what it is built with

expo and react native for the android app, the iphone app and the website. the server runs on vercel and the database is mongodb.

## try it

it is live at [manonym.buzz](https://manonym.buzz) and on [google play](https://play.google.com/store/apps/details?id=com.deliva.manonym).

to run it yourself you need node and a mongodb database. copy `.env.example` to `.env`, then:

```bash
npm install
```

```bash
npm run api
```

and in another terminal:

```bash
npm run dev
```

the full steps are in [docs/SETUP.md](docs/SETUP.md).

## want to help

it is open now, so come in. if something is broken open an issue, if you can fix it send a pull request. it does not have to be big.

## licence

[MIT](LICENSE). use it, change it, share it. just keep the licence with it.

— Adeleke Michael Olamide
