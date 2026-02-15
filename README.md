# ANONYM

**Private. Temporary. Secure.**

A fully anonymous, ephemeral chat application built with Expo and Supabase. Messages automatically delete after a configurable time period, and users remain completely anonymous. No registration, no tracking, no permanent records.

## ✨ Features

### 🎭 Complete Anonymity
- **No sign-up or login required** - Start chatting instantly
- **Anonymous sessions** - Each device gets a unique ID, no personal data collected
- **No user profiles** - Everyone remains completely anonymous
- **Privacy first** - We don't know who you are, and we like it that way

### ⏱️ Ephemeral Messages
- **Auto-deletion** - Messages expire automatically (6-72 hours)
- **Configurable expiration** - Room creator sets the lifetime
- **Automatic cleanup** - Server removes expired messages and media
- **No permanent storage** - Everything disappears when it expires

### 💬 Rich Messaging
- **Text messages** - Send instant text messages
- **Reactions** - React to messages with emojis (👍, ❤️, 😂, 😮, 😢, 🙏)
- **Replies** - Thread conversations by replying to specific messages
- **Media sharing** - Images, videos, GIFs, and stickers
- **Real-time delivery** - Messages appear instantly using Supabase Realtime

### 📸 Media Support & Editing
- **Image sharing** - Upload photos from gallery or take new ones
- **Video sharing** - Share video clips with automatic compression
- **GIF picker** - Browse and send animated GIFs via Giphy
- **Sticker library** - Express yourself with fun stickers
- **Text overlay** - Add custom text to images with color, size, and alignment options
- **Drawing tools** - Draw directly on images with multiple colors and brush sizes
- **Smart compression** - Media is optimized for fast delivery
- **Media viewer** - Full-screen view with zoom and sharing

### 🔒 Security & Privacy
- **Screenshot protection** - Prevents screenshots on supported platforms
- **Screen recording block** - Stops screen recording attempts
- **Encrypted storage** - All data encrypted in transit and at rest
- **No personal data** - Zero collection of names, emails, or identifiers
- **Secure deletion** - Expired content is permanently removed

### 📱 Smart Features
- **Offline support** - Queue messages when offline, sync when back online
- **Local caching** - Fast loading with SQLite caching
- **Share messages** - Export messages as images to share outside the app
- **Copy to clipboard** - Copy message text with one tap
- **Swipe to reply** - Natural gesture to reply to messages
- **Long press actions** - Quick access to reactions and more

### 💰 Ad-Free Option
- **Free tier** - Use with occasional ads
- **Premium upgrade** - One-time payment for lifetime ad-free experience
- **Ad triggers**: Every 10 minutes or after 200 messages
- **Paystack integration** - Secure payment processing

### 🔗 Smart Deep Linking
- **Universal links** - Share rooms with custom domain links
- **App detection** - Automatically opens in app if installed
- **App store redirect** - Sends to iOS/Android store if app not installed
- **Web fallback** - Works seamlessly in browsers
- **One-click join** - Recipients join rooms instantly via shared link

> 📖 **Setting up custom domain deep links?** See [DEEP_LINK_SETUP.md](DEEP_LINK_SETUP.md) for complete configuration guide.

## 📱 How to Use

### Getting Started

#### Creating a Room
1. Open the app
2. Select message expiration time (6, 12, 24, 48, or 72 hours)
3. Tap **"Create Room"**
4. Share the 6-character room code with others
5. Wait for others to join and start chatting

#### Joining a Room
1. Get a room code from someone
2. Enter the code in the **"Join Room"** field
3. Tap **"Join"**
4. Start chatting instantly - no account needed!

### Chatting Features

#### Sending Messages
1. **Text**: Type in the message box and tap the send button
2. **Media**: Tap the paperclip icon (📎) to open media options
   - **Camera**: Take a photo instantly
   - **Gallery Images**: Choose from your photo library
   - **Gallery Videos**: Select a video to share
   - **GIFs**: Browse trending GIFs from Giphy
   - **Stickers**: Pick from fun stickers

#### Editing Photos & Videos
After selecting media, you can edit before sending:
1. **Add Text** - Tap the Text (T) button to add custom text
   - Choose text color and background
   - Adjust font size (18-48pt)
   - Set text alignment (left, center, right)
   - Drag text to reposition
2. **Add Stickers** - Tap the Stickers (😊) button to add emoji stickers
   - Choose from a variety of emojis
   - Drag to position anywhere on the image
3. **Draw** - Tap the Draw (✏️) button to draw on images
   - Select from 10 different colors
   - Choose brush size (2-16pt)
   - Undo or clear your drawings
4. **Trim Videos** - For videos, tap Trim (✂️) to adjust length

#### Reacting to Messages
1. **Long press** any message
2. Choose from 6 reactions: 👍 ❤️ 😂 😮 😢 🙏
3. Reactions appear below the message
4. Tap a reaction on a message to add your own

#### Replying to Messages
1. **Swipe right** on any message (or swipe left on your own messages)
2. The message appears in a reply preview at the bottom
3. Type your reply and send
4. The reply shows the original message context
5. Tap **"✕"** to cancel replying

#### Message Actions (Long Press)
- **React** - Add emoji reactions
- **Reply** - Start a threaded conversation
- **Copy** - Copy message text to clipboard
- **Share** - Export message as image

#### Media Viewing
1. Tap any image or video in chat
2. Full-screen viewer opens
3. Pinch to zoom on images
4. Tap **share icon** to export media
5. Swipe down or tap **"✕"** to close

### Room Management

#### Room Info (Header)
- **Room code** - Displayed at the top, tap to copy
- **Expiration time** - Shows when messages will be deleted
- **Active status** - Green dot indicates room is active
- **Back button** - Return to room list

#### Sharing Room Code
1. Tap the **"Share"** button (Share2 icon) in header
2. Share via your device's native share menu
3. Others can join using the code

### Settings

#### Premium Upgrade
1. Go to **Settings** tab
2. Tap **"Upgrade to Premium"**
3. Complete payment (₹2,000 one-time)
4. Enjoy ad-free experience forever

#### App Information
- View privacy policy
- Read terms of service
- Check refund policy
- See app version and legal info

### Privacy Features

#### Screenshot Protection
- Automatically enabled in all chat rooms
- Prevents screenshots and screen recordings
- Viewers see a black screen if attempted
- Works on Android and iOS native builds

#### Message Expiration
- Each message shows time until deletion
- Hours remaining displayed on messages
- Expired messages automatically removed
- Media files also deleted with messages

### Offline Mode

#### How It Works
- Messages sent offline are queued locally
- Orange banner shows offline status
- When back online, messages auto-sync
- Failed messages show retry option

#### Using Offline
1. Messages queue automatically when offline
2. Continue chatting - they'll send when connected
3. View previously loaded messages anytime
4. New messages sync when you reconnect

## 🎨 Design & Branding

### Visual Identity
- **Name**: ANONYM
- **Tagline**: "Private. Temporary. Secure."
- **Logo**: Minimalist "M" icon with blur effects
- **Color Scheme**: Dark mode with green accents (#4CAF50)
- **Typography**: Bold, spaced letters for impact

### Empty State Branding
- Blurred logo background (15% opacity)
- Large "ANONYM" text watermark
- Subtle tagline display
- Professional, modern aesthetic

### UI/UX Philosophy
- **Minimal friction** - No signup barriers
- **Clear feedback** - Visual indicators for all actions
- **Privacy-first** - Screenshot protection and ephemeral design
- **Accessible** - Gestures and buttons for all interactions
- **Native feel** - Platform-appropriate interactions

## 🛠️ Tech Stack

### Frontend
- **Expo SDK 54** - React Native framework
- **Expo Router** - File-based navigation
- **React Native** - Cross-platform mobile development
- **TypeScript** - Type-safe code

### Backend
- **Supabase** - Backend as a service
- **PostgreSQL** - Relational database
- **Supabase Storage** - Media file storage
- **Supabase Realtime** - WebSocket connections
- **Edge Functions** - Serverless functions (Deno)

### Key Libraries
- **expo-blur** - Blur effects for branding
- **expo-camera** - Camera integration
- **expo-image-picker** - Media selection
- **expo-image-manipulator** - Image compression
- **react-native-view-shot** - Screenshot capture
- **expo-screen-capture** - Screenshot prevention
- **@react-native-async-storage** - Local storage
- **expo-sqlite** - Local database caching
- **@react-native-community/netinfo** - Network status
- **lucide-react-native** - Icon library

### Payment & Monetization
- **Paystack** - Payment processing (₹2,000 premium)
- **Google AdMob** - Ad delivery (free tier)

## 🗄️ Database Schema

### Tables

#### `chat_rooms`
Stores chat room information and settings.
```sql
- id (uuid, primary key)
- code (text, unique) - 6-character room code
- expires_at (timestamptz) - When room expires
- message_lifetime_hours (integer) - Message expiration time
- created_at (timestamptz)
```

#### `messages`
Stores all chat messages with expiration.
```sql
- id (uuid, primary key)
- room_id (uuid, foreign key)
- session_id (text) - Anonymous user identifier
- content (text) - Message text
- media_url (text, nullable) - URL to media file
- media_type (text, nullable) - 'image', 'video', 'gif', 'sticker'
- reply_to_id (uuid, nullable) - Parent message for replies
- reactions (jsonb) - Emoji reactions {emoji: count}
- expires_at (timestamptz) - Auto-delete time
- created_at (timestamptz)
```

#### `subscriptions`
Tracks premium subscriptions and payments.
```sql
- id (uuid, primary key)
- session_id (text, unique) - Device identifier
- payment_reference (text) - Paystack reference
- amount (numeric) - Payment amount
- status (text) - 'pending', 'completed', 'failed'
- payment_method (text) - Payment provider
- created_at (timestamptz)
```

#### `ad_tracking`
Monitors ad display frequency per session.
```sql
- id (uuid, primary key)
- session_id (text)
- last_ad_time (timestamptz) - Last ad shown
- message_count (integer) - Messages read
- created_at (timestamptz)
- updated_at (timestamptz)
```

### Row Level Security (RLS)

All tables have RLS enabled with policies:
- **Public read** - Anyone can view active data
- **Authenticated write** - Based on session_id
- **Automatic cleanup** - Expired data is inaccessible

### Storage Buckets

#### `chat-media`
Stores uploaded images and videos.
- **Public read access** - Anyone with URL can view
- **Authenticated upload** - Any session can upload
- **Automatic deletion** - Files removed with expired messages
- **Size limits** - Enforced at application level

### Automatic Cleanup

#### Edge Function: `cleanup-messages`
Runs periodically to delete expired content.

**What it does:**
1. Finds all expired messages
2. Deletes associated media files from storage
3. Removes message records from database
4. Cleans up orphaned room data

**Manual trigger:**
```bash
curl -X POST \
  https://wtacmdlgckblazqzmakr.supabase.co/functions/v1/cleanup-messages \
  -H "Authorization: Bearer YOUR_ANON_KEY"
```

**Automatic scheduling options:**
- Supabase Database Webhooks (pg_cron)
- External cron services (cron-job.org)
- CI/CD scheduled workflows (GitHub Actions)
- Vercel Cron Jobs

#### Edge Function: `verify-payment`
Validates Paystack payment callbacks.

**What it does:**
1. Receives webhook from Paystack
2. Verifies payment authenticity
3. Updates subscription status
4. Activates premium features

## 🔐 Privacy & Security

### Data Protection
- **No Personal Data**: Zero collection of names, emails, phone numbers, or identifiers
- **Anonymous Sessions**: Each device generates a unique local session ID
- **No User Tracking**: No analytics, no tracking pixels, no behavioral data
- **Encrypted Transport**: All data encrypted in transit (HTTPS/WSS)
- **Encrypted Storage**: Data at rest encrypted by Supabase

### Screenshot Protection
- **Native Prevention**: Uses platform APIs to block screenshots
- **Screen Recording Block**: Prevents screen recording on supported platforms
- **Content Security**: Protects sensitive conversations from capture
- **Platform Support**: Works on Android and iOS (native builds only)

### Ephemeral Design
- **Time-Limited Messages**: All messages auto-delete (6-72 hours)
- **Media Auto-Delete**: Images and videos removed with messages
- **Room Expiration**: Inactive rooms automatically cleaned up
- **No Message History**: Past messages cannot be recovered
- **Server-Side Deletion**: Expired data permanently removed from servers

### Access Control
- **Room Codes Only**: Access requires 6-character code
- **No User Authentication**: No passwords, no logins
- **Temporary Access**: Rooms expire after inactivity
- **Session-Based**: Access tied to device session only

### Compliance
- **Privacy by Design**: Built with privacy as core principle
- **Minimal Data Collection**: Only what's needed for functionality
- **User Control**: Users decide message lifetime
- **Transparent**: Open about what data we store (none)

## 💻 Development

### Prerequisites
- **Node.js** 18+ (LTS recommended)
- **npm** 9+ or **yarn** 1.22+
- **Expo CLI** (installed globally or via npx)
- **Supabase Account** (for backend services)
- **Git** (for version control)

### Local Setup

#### 1. Clone Repository
```bash
git clone <repository-url>
cd anonym
```

#### 2. Install Dependencies
```bash
npm install
```

#### 3. Environment Configuration
All environment variables are pre-configured in `.env`:
```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

#### 4. Database Setup
Migrations are in `supabase/migrations/`:
1. Create Supabase project
2. Run migrations in order
3. Set up storage bucket `chat-media`
4. Configure RLS policies

#### 5. Run Development Server
```bash
npm run dev
```

Opens Expo DevTools:
- Press `w` for web
- Scan QR code for mobile (Expo Go)
- Press `a` for Android emulator
- Press `i` for iOS simulator

### Project Structure
```
anonym/
├── app/                    # Expo Router pages
│   ├── (tabs)/            # Tab navigation screens
│   │   ├── index.tsx      # Home/Rooms screen
│   │   └── settings.tsx   # Settings screen
│   ├── chat/[id].tsx      # Chat room screen
│   ├── legal/             # Legal documents
│   └── payment.tsx        # Payment screen
├── components/            # Reusable components
│   ├── MediaMessage.tsx
│   ├── MediaViewer.tsx
│   ├── ReactionPicker.tsx
│   └── ...
├── lib/                   # Business logic
│   ├── database.ts        # SQLite caching
│   ├── supabase.ts        # Supabase client
│   ├── mediaService.ts    # Media handling
│   ├── offlineService.ts  # Offline queue
│   └── ...
├── types/                 # TypeScript types
├── supabase/             # Backend code
│   ├── migrations/       # Database migrations
│   └── functions/        # Edge functions
└── assets/               # Images, fonts, etc.
```

### Development Commands

#### Run Development Server
```bash
npm run dev
```

#### Type Checking
```bash
npm run typecheck
```

#### Linting
```bash
npm run lint
```

#### Build for Web
```bash
npm run build:web
```

#### Build for Android
```bash
npm run android
```

#### Build for iOS
```bash
npm run ios
```

### Testing Locally

#### Web Testing
1. Run `npm run dev`
2. Press `w` to open in browser
3. Test all features except:
   - Screenshot protection (native only)
   - Camera (requires device)
   - Push notifications (native only)

#### Mobile Testing (Expo Go)
1. Run `npm run dev`
2. Scan QR code with Expo Go app
3. Test basic features
4. Note: Some features require development build:
   - Screenshot protection
   - AdMob ads
   - Native modules

#### Mobile Testing (Development Build)
```bash
# Install EAS CLI
npm install -g eas-cli

# Build for Android
eas build --profile development --platform android

# Build for iOS
eas build --profile development --platform ios
```

### Code Style

#### TypeScript
- Strict mode enabled
- No implicit any
- Proper type definitions

#### React Native
- Functional components only
- Hooks for state management
- StyleSheet for styling (no NativeWind)

#### File Organization
- One component per file
- Related functions in same file
- Separate business logic from UI
- Keep files under 300 lines when possible

## 💳 Payment Integration

### Current Implementation: Paystack

The app uses Paystack for payment processing (₹2,000 one-time premium upgrade).

#### How It Works
1. User taps "Upgrade to Premium" in settings
2. Payment screen opens with Paystack WebView
3. User completes payment via Paystack
4. Webhook triggers `verify-payment` Edge Function
5. Subscription status updated in database
6. Premium features activated immediately

#### Configuration
```typescript
// lib/paystackService.ts
const PAYSTACK_PUBLIC_KEY = 'your_public_key';
const PAYSTACK_SECRET_KEY = 'your_secret_key'; // Edge function only
```

#### Testing
1. Use Paystack test keys for development
2. Use test card: 4084 0840 8408 4081
3. Any CVV and future expiry date

#### Production Deployment
1. Replace test keys with live keys
2. Configure webhook URL in Paystack dashboard
3. Set webhook URL to your Edge Function
4. Verify SSL certificate on webhook endpoint

### Alternative Payment Options

#### For Mobile Apps: RevenueCat
For App Store and Google Play in-app purchases:
1. Install RevenueCat SDK
2. Configure products in stores
3. Update payment flow to use RevenueCat
4. Docs: https://www.revenuecat.com/docs/getting-started/installation/expo

#### For Web Only: Stripe
For web-only payment processing:
1. Install Stripe SDK
2. Create Edge Function for payment intent
3. Update payment screen with Stripe Elements
4. Handle webhooks for confirmation

## 📢 Ad Integration

### Google AdMob Setup

**Current Configuration:**
- **AdMob App ID**: `ca-app-pub-9427942116395472~4490029758`
- **Banner Ad Unit**: `ca-app-pub-9427942116395472/3348046898`
- **Package**: `react-native-google-mobile-ads`
- **Platform Support**: Android & iOS (native builds only)

#### Ad Display Rules
- **Time-based**: Show ad every 10 minutes
- **Message-based**: Show ad after reading 200 messages
- **Premium bypass**: Subscribers never see ads

#### Configuration Files
- `app.json` - AdMob plugin and app IDs
- `lib/admob.ts` - Initialization and ad units (if implemented)
- Ad modal triggers automatically based on usage

#### Development Testing
1. Build native app: `eas build --profile development`
2. AdMob SDK included automatically
3. Test with real devices (ads won't show in Expo Go)
4. Use test mode for development

#### Production Notes
- Replace test IDs with production IDs
- Configure mediation in AdMob dashboard
- Monitor fill rates and eCPM
- Add test devices during QA

## 🚀 Deployment

### Web Deployment

#### Build Process
```bash
# Build optimized web bundle
npm run build:web

# Output directory: dist/
```

#### Hosting Options

**Vercel** (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

**Netlify**
```bash
# Install Netlify CLI
npm i -g netlify-cli

# Deploy
netlify deploy --prod --dir=dist
```

**Static Hosting**
- Upload `dist/` folder to any static host
- Configure custom domain
- Enable HTTPS
- Set up CDN for performance

#### Environment Variables
Set these in hosting provider:
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`

### Mobile Deployment

#### Prerequisites
1. **Expo Account** - Sign up at expo.dev
2. **EAS CLI** - `npm install -g eas-cli`
3. **App Store Accounts**
   - Apple Developer Account ($99/year)
   - Google Play Console ($25 one-time)

#### Build Configuration

Create `eas.json`:
```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "distribution": "store"
    }
  }
}
```

#### Android Deployment

**1. Build APK/AAB**
```bash
# Production build
eas build --platform android --profile production

# Download APK for testing
eas build --platform android --profile preview
```

**2. Submit to Google Play**
```bash
# Automated submission
eas submit --platform android

# Or manually upload AAB to Play Console
```

**3. Play Store Listing**
- App name, description, screenshots
- Privacy policy URL
- Content rating questionnaire
- Release tracks (internal → closed → open → production)

#### iOS Deployment

**1. Build IPA**
```bash
# Production build
eas build --platform ios --profile production
```

**2. Submit to App Store**
```bash
# Automated submission
eas submit --platform ios

# Or use Xcode Transporter
```

**3. App Store Listing**
- App name, subtitle, description
- Screenshots for all device sizes
- Privacy policy and terms
- App Review information
- Release method (manual or automatic)

#### Pre-Launch Checklist
- [ ] Replace all test API keys with production keys
- [ ] Update Paystack to live mode
- [ ] Configure AdMob with production IDs
- [ ] Set up Supabase production environment
- [ ] Test payment flow end-to-end
- [ ] Verify screenshot protection works
- [ ] Test offline mode thoroughly
- [ ] Check all legal documents (Privacy, Terms, Refund)
- [ ] Configure app store listings
- [ ] Set up crash reporting (Sentry)
- [ ] Configure analytics (if needed)
- [ ] Test on multiple devices
- [ ] Verify auto-cleanup Edge Function runs

### Backend Deployment

#### Supabase Setup
1. **Production Project**
   - Create new Supabase project
   - Run all migrations
   - Set up storage buckets
   - Configure RLS policies

2. **Edge Functions**
```bash
# Deploy cleanup function
supabase functions deploy cleanup-messages

# Deploy payment verification
supabase functions deploy verify-payment
```

3. **Scheduled Jobs**
Set up cron for message cleanup:
- Use Supabase pg_cron extension
- Or external service (GitHub Actions, cron-job.org)

Example GitHub Action (`.github/workflows/cleanup.yml`):
```yaml
name: Cleanup Messages
on:
  schedule:
    - cron: '0 * * * *'  # Every hour
jobs:
  cleanup:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger cleanup
        run: |
          curl -X POST \
            https://YOUR_PROJECT.supabase.co/functions/v1/cleanup-messages \
            -H "Authorization: Bearer ${{ secrets.SUPABASE_ANON_KEY }}"
```

#### Webhook Configuration

**Paystack Webhooks**
1. Go to Paystack Dashboard → Settings → Webhooks
2. Add webhook URL: `https://YOUR_PROJECT.supabase.co/functions/v1/verify-payment`
3. Select events: `charge.success`
4. Save and test

## 🔧 Troubleshooting

### Common Issues

#### Build Errors
- **Clear cache**: `npm run clean && npm install`
- **Check Node version**: Use Node 18 LTS
- **Update dependencies**: `npm update`

#### Supabase Connection
- Verify `.env` has correct values
- Check RLS policies allow access
- Test with Supabase Studio query editor

#### Media Upload Fails
- Check storage bucket exists: `chat-media`
- Verify bucket is public for reads
- Check file size limits (10MB default)

#### Offline Mode Issues
- Check SQLite database initialization
- Verify NetInfo detects connection
- Test queue processing logic

#### Screenshot Protection Not Working
- Requires native build (not Expo Go)
- Android: Check MainActivity implementation
- iOS: Check Info.plist configuration

## 📄 License

Proprietary - All rights reserved

## 🤝 Contributing

This is a private project. Contributions are not accepted at this time.

## 📧 Support

For issues or questions, please contact the project maintainer.

---

Built with ❤️ using Expo and Supabase
