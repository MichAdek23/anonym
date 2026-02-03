# Anonymous Chat App

A fully anonymous, ephemeral chat application built with Expo and Supabase. Messages automatically delete after a configurable time period, and users remain completely anonymous.

## Features

- **Complete Anonymity**: No sign-up or login required. Chat without any identity.
- **Ephemeral Messages**: All messages automatically delete after a set time (configurable by room creator).
- **Media Support**: Share images and videos with automatic compression.
- **Screenshot Protection**: Prevents screenshots and screen recording (on supported platforms).
- **Ad-Supported with Premium Option**: Free with ads, or pay once for lifetime ad-free access.
- **Real-time Messaging**: Instant message delivery using Supabase Realtime.
- **Room-Based Chat**: Create or join private chat rooms using simple 6-character codes.

## How It Works

### Creating a Room
1. Open the app
2. Set the message expiration time (default: 24 hours)
3. Click "Create Room"
4. Share the room code with others

### Joining a Room
1. Get a room code from someone
2. Enter it in the "Join Room" section
3. Start chatting instantly

### Messaging
- Send text messages
- Upload images from gallery
- Upload videos from gallery
- Take photos with camera
- Media files are automatically compressed for optimal performance

### Ad System
Free users will see ads:
- Every 10 minutes
- After reading 200 messages

Upgrade to Premium for ₹2,000 (one-time) to remove all ads forever.

## Tech Stack

- **Frontend**: Expo (React Native)
- **Backend**: Supabase
- **Database**: PostgreSQL (via Supabase)
- **Storage**: Supabase Storage
- **Real-time**: Supabase Realtime subscriptions
- **Edge Functions**: Deno (for automated cleanup)

## Database Schema

### Tables
- `chat_rooms`: Stores room information and expiration settings
- `messages`: Stores chat messages with expiration timestamps
- `subscriptions`: Tracks premium subscriptions
- `ad_tracking`: Monitors ad display frequency per session

### Automatic Cleanup
A Supabase Edge Function (`cleanup-messages`) runs periodically to delete expired messages and associated media files.

To manually trigger cleanup, call:
```
POST https://wtacmdlgckblazqzmakr.supabase.co/functions/v1/cleanup-messages
```

## Privacy & Security

- **No Personal Data**: The app doesn't collect names, emails, or any personal information.
- **Anonymous Sessions**: Each device gets a unique anonymous session ID stored locally.
- **Screenshot Prevention**: Enabled on supported platforms to protect chat content.
- **Automatic Deletion**: Messages are permanently deleted after expiration.
- **Secure Storage**: All data encrypted in transit and at rest.

## Development

### Prerequisites
- Node.js 16+
- npm or yarn
- Expo CLI

### Installation
```bash
npm install
```

### Run Development Server
```bash
npm run dev
```

### Build for Web
```bash
npm run build:web
```

### Environment Variables
All environment variables are pre-configured in `.env`:
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`

## Payment Integration

The payment screen currently uses a simulated payment flow. For production:

1. **Mobile Apps**: Use RevenueCat for in-app purchases
   - Integrates with Apple App Store and Google Play Store
   - Follow: https://www.revenuecat.com/docs/getting-started/installation/expo

2. **Web**: Use Razorpay or Stripe
   - Implement payment gateway in Edge Function
   - Update payment screen to call the function

## Ad Integration

Google AdMob is fully integrated and configured:

**Current Setup:**
- AdMob App ID: `ca-app-pub-9427942116395472~4490029758`
- Banner Ad Unit (After 200 Messages): `ca-app-pub-9427942116395472/3348046898`
- Package: `react-native-google-mobile-ads`
- Auto-initializes on app start
- Shows banner ads in the ad modal on mobile devices
- Web platform shows placeholder (ads only display on mobile)

**Configuration Files:**
- `app.json`: AdMob plugin configuration with app IDs (fully configured)
- `lib/admob.ts`: AdMob initialization and ad unit constants
- `app/ad-modal.tsx`: Banner ad display with fallback

**For Native Build:**
1. Create an Expo development build: `eas build --profile development`
2. The AdMob SDK will be included automatically via the plugin
3. Test with your banner ad unit ID on real devices
4. Ads will display according to your AdMob dashboard settings

**Important Notes:**
- AdMob requires a native build - ads won't show in Expo Go or web preview
- The app uses your production ad unit ID and App ID (already configured)
- Consider adding test device IDs during development
- All AdMob IDs are properly configured in `app.json`

## Screenshot Prevention

### Android
Uses `FLAG_SECURE` to prevent screenshots and screen recording. This requires native code:

1. Create a custom native module
2. Set `FLAG_SECURE` on the activity window
3. For Expo development build, see: https://docs.expo.dev/modules/

### iOS
Uses similar approach with native code to detect and prevent screenshots.

### Web
Limited prevention - logs attempts but cannot fully block screenshots in browser.

## Deployment

### Web
1. Build: `npm run build:web`
2. Deploy `dist/` folder to any static hosting (Vercel, Netlify, etc.)

### Mobile
1. Create development build with Expo
2. Configure payment provider (RevenueCat)
3. Configure ad network
4. Submit to app stores

## Automatic Message Cleanup

Set up a cron job to call the cleanup function regularly:

```bash
# Example: Run every hour
0 * * * * curl -X POST https://wtacmdlgckblazqzmakr.supabase.co/functions/v1/cleanup-messages
```

Or use a service like:
- Supabase Database Webhooks
- Vercel Cron Jobs
- GitHub Actions scheduled workflows

## License

Proprietary - All rights reserved
