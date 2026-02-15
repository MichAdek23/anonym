# Deep Link Setup Guide

This guide explains how to set up custom domain deep links for your anonymous chat app.

## Overview

The app is configured to use universal/app links that:
- Open the app directly if it's installed on the user's device
- Redirect to the appropriate app store (iOS App Store or Google Play) if the app is not installed
- Work seamlessly on web browsers

## Step 1: Purchase and Configure Your Domain

1. Purchase a domain name (e.g., `anonym.chat`, `chatanon.com`, etc.)
2. Point your domain to your web hosting or deploy the Expo web build to a hosting service

## Step 2: Update Configuration Files

### 2.1 Update `app/chat/[id].tsx`

Replace the domain constant with your actual domain:

```typescript
const DEEP_LINK_DOMAIN = 'https://yourdomain.com';
```

Change to:

```typescript
const DEEP_LINK_DOMAIN = 'https://anonym.chat';  // Your actual domain
```

### 2.2 Update `app/join/[code].tsx`

Update the app store IDs:

```typescript
const APP_STORE_ID = 'YOUR_IOS_APP_ID';  // Replace with your iOS App Store ID
const PLAY_STORE_ID = 'com.anonymouschat.app';  // Your Android package name (already correct)
```

### 2.3 Update `app.json`

Replace all instances of `yourdomain.com` with your actual domain:

**For iOS (associatedDomains):**
```json
"associatedDomains": [
  "applinks:anonym.chat",
  "applinks:www.anonym.chat"
]
```

**For Android (intentFilters):**
```json
"data": [
  {
    "scheme": "https",
    "host": "anonym.chat",
    "pathPrefix": "/join"
  },
  {
    "scheme": "https",
    "host": "www.anonym.chat",
    "pathPrefix": "/join"
  }
]
```

## Step 3: iOS Universal Links Setup

### 3.1 Create Apple App Site Association File

Create a file named `apple-app-site-association` (no extension) in the root of your domain:

```json
{
  "applinks": {
    "apps": [],
    "details": [
      {
        "appID": "TEAMID.com.anonymouschat.app",
        "paths": ["/join/*"]
      }
    ]
  }
}
```

Replace `TEAMID` with your Apple Developer Team ID.

### 3.2 Host the File

Upload this file to your web server at:
- `https://yourdomain.com/.well-known/apple-app-site-association`
- `https://yourdomain.com/apple-app-site-association`

**Important:** The file must:
- Be served with `Content-Type: application/json`
- Be accessible via HTTPS
- Not have a file extension

### 3.3 Verify iOS Setup

Test your setup at: https://search.developer.apple.com/appsearch-validation-tool/

## Step 4: Android App Links Setup

### 4.1 Create Digital Asset Links File

Create a file named `assetlinks.json`:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "com.anonymouschat.app",
    "sha256_cert_fingerprints": [
      "YOUR_APP_SHA256_FINGERPRINT"
    ]
  }
}]
```

To get your SHA256 fingerprint, run:
```bash
keytool -list -v -keystore YOUR_KEYSTORE.keystore
```

### 4.2 Host the File

Upload to: `https://yourdomain.com/.well-known/assetlinks.json`

**Important:** The file must:
- Be served with `Content-Type: application/json`
- Be accessible via HTTPS

### 4.3 Verify Android Setup

Test at: https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://yourdomain.com

## Step 5: Deploy Your Web App

Deploy the Expo web build to your domain:

```bash
npx expo export --platform web
```

Upload the contents of the `dist` folder to your web hosting.

## Step 6: Test Deep Links

### Test URLs

When sharing a room, users will receive a link like:
```
https://yourdomain.com/join/ABC123
```

### Testing Scenarios

1. **Web Browser (No App Installed):**
   - Click the link
   - Should redirect to app store

2. **Mobile Device (App Installed):**
   - Click the link
   - Should open directly in the app to the room

3. **Web Browser (Desktop):**
   - Click the link
   - Should open the web version of the app

## Step 7: Update App Store Listings

Make sure to configure the "Universal Links" or "App Links" in your app store listings:

### iOS App Store Connect
1. Go to App Store Connect
2. Select your app
3. Go to App Information
4. Add your domain under "Associated Domains"

### Google Play Console
1. Go to Play Console
2. Select your app
3. Go to App Content → App integrity
4. Configure App Links

## Troubleshooting

### iOS Universal Links Not Working
- Verify the `apple-app-site-association` file is accessible
- Check that your Team ID is correct
- Ensure the app is installed via TestFlight or App Store (not via Xcode direct install)

### Android App Links Not Working
- Verify `assetlinks.json` is accessible
- Check SHA256 fingerprint matches your signing key
- Test the Digital Asset Links API response

### Links Open in Browser Instead of App
- Universal/App links can be disabled by long-pressing links
- In iOS, the user must have tapped the link from a different domain
- Try force-quitting and reopening the app

## How It Works

1. User shares a room using the share button
2. Share dialog shows: `https://yourdomain.com/join/ABC123`
3. Recipient clicks the link:
   - **If app is installed:** OS detects the universal/app link and opens the app directly to the room
   - **If app is not installed:** Web page opens, detects no app, and redirects to the appropriate app store
   - **On web:** Redirects to the chat room page

This creates a seamless experience across all platforms!
