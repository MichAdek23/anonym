# Open invite links in the phone apps

Invite links look like `https://manonym.buzz/join#CODE` and personal links like `https://manonym.buzz/dm#CODE`. Without this setup they open the website, which works as well.

Phones only open an app for a web address when the site confirms that the two belong together. That takes one file for each platform. Examples are in `.well-known/`.

## Android

`public/.well-known/assetlinks.json` holds the fingerprint of the key that signs the app. If you sign with another key, or Google Play signs for you, add that fingerprint to the list. Forks need their own package name and key.

## iPhone

1. Copy `.well-known/apple-app-site-association.example` to `public/.well-known/apple-app-site-association`, with no file extension.
2. Replace `TEAMID` with your Apple Developer Team ID.

## Then

1. Deploy the website and check that both files open in a browser under `https://manonym.buzz/.well-known/`.
2. Install a new build of the app. Phones check the files at installation.
3. Tap a link in another app, such as a message. Typing it into a browser stays in the browser.

For another domain, also change `associatedDomains` and `intentFilters` in `app.json` and `SITE_URL` in `lib/config.ts`.
