# Manonym

**Private conversations. Zero footprint.**

Manonym is a fully anonymous, ephemeral chat application built with Expo and Supabase. Users create or join temporary chat rooms using a 6-digit code -- no sign-up, no login, no personal data collected. Messages automatically self-destruct after a configurable time period, and all media files are permanently removed alongside them.

---

## Table of Contents

- [Features](#features)
- [How It Works](#how-it-works)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Database Schema](#database-schema)
- [Edge Functions](#edge-functions)
- [Landing Page](#landing-page)
- [Deep Linking](#deep-linking)
- [Payment Integration](#payment-integration)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Features

### Complete Anonymity

- No sign-up, login, or email required
- Anonymous session IDs generated per device -- no personal data collected
- No user profiles, no tracking pixels, no behavioral analytics
- The platform never knows who you are

### Self-Destructing Messages

- Messages auto-delete after a configurable window (6, 12, 24, 48, or 72 hours)
- Room creator sets the message lifetime at room creation
- Server-side cleanup permanently removes expired messages and associated media
- Past messages cannot be recovered once expired

### Rich Messaging

- Real-time message delivery via Supabase Realtime (WebSocket)
- Emoji reactions on any message (thumbs up, heart, laugh, wow, sad, pray)
- Threaded replies -- swipe to reply to specific messages
- Copy message text to clipboard with one tap
- Long-press context menu for reactions, replies, copy, and share

### Media Support and Editing

- Share images from gallery or take photos inline with the built-in camera
- Share video clips with automatic compression
- Browse and send GIFs via GIPHY integration (proxied through an edge function)
- Sticker picker with a curated emoji sticker library
- Media editor before sending:
  - Text overlay with custom color, size, background, and alignment
  - Drawing tools with multiple colors and brush sizes
  - Sticker placement on images
  - Video trimming
- Full-screen media viewer with pinch-to-zoom and sharing

### Security and Privacy

- Screenshot protection -- prevents captures on supported platforms
- Screen recording blocking on iOS and Android native builds
- All data encrypted in transit (HTTPS/WSS) and at rest (Supabase)
- No permanent storage -- everything expires and is permanently deleted
- Room access requires the 6-character code

### Offline Support

- Messages sent while offline are queued locally
- Orange banner indicates offline status
- Queued messages auto-sync when connectivity returns
- Previously loaded messages remain viewable offline
- Failed messages show a retry option

### Smart Room Management

- Recent room quick-access on the home screen with unread message badges
- Live/offline status indicators for active rooms
- Last viewed message tracking across sessions
- QR code generation for easy room sharing
- Native share sheet integration for distributing room codes

### Cross-Platform

- Runs on iOS, Android, and Web from a single codebase
- Responsive landing page for web visitors
- Platform-specific optimizations (haptics on mobile, mouse interactions on web)
- Deep linking with app detection and store redirects

### Premium Upgrade

- Free tier with full functionality
- One-time premium payment via Paystack removes ads
- Premium subscribers can optionally toggle screenshot/recording protection
- Payment verification handled server-side via edge function webhook

---

## How It Works

### Creating a Room

1. Open the app (or visit the web version)
2. Select message expiration time (6, 12, 24, 48, or 72 hours)
3. Tap "Create Room"
4. Share the generated 6-character code with others via text, QR code, or deep link
5. Wait for participants to join and start chatting

### Joining a Room

1. Receive a room code from someone (text, QR code, or deep link)
2. Enter the code in the "Join Room" field
3. Tap "Join"
4. Start chatting instantly -- no account creation needed

### Sending Messages

- **Text**: Type in the message input and tap send
- **Media**: Tap the attachment icon to access:
  - Camera (take a photo inline)
  - Gallery images
  - Gallery videos
  - GIF browser (powered by GIPHY)
  - Sticker picker
- **Edit before sending**: Add text overlays, draw on images, place stickers, or trim videos

### Reactions and Replies

- Long-press any message to access the reaction picker
- Swipe right on a message to reply (swipe left on your own messages)
- Tap an existing reaction on a message to add your own
- Replies show the original message context inline

---

## Tech Stack

### Frontend

| Technology | Version | Purpose |
|---|---|---|
| React Native | 0.81.5 | Cross-platform mobile framework |
| Expo SDK | 54.0.33 | Managed React Native workflow |
| Expo Router | 6.0.23 | File-based navigation |
| React | 19.1.0 | UI library |
| TypeScript | 5.9.2 | Type safety |
| React Native Web | 0.21.2 | Web platform support |
| React Native Reanimated | 4.1.1 | High-performance animations |
| React Native Gesture Handler | 2.28.0 | Native gesture handling |
| Lucide React Native | 0.544.0 | Icon library |
| Expo Linear Gradient | 15.0.8 | Gradient effects |
| Expo Blur | 15.0.8 | Blur effects |

### Backend

| Technology | Purpose |
|---|---|
| Supabase | Backend as a service (PostgreSQL, Auth, Storage, Realtime) |
| PostgreSQL | Relational database |
| Supabase Storage | Media file storage with automatic cleanup |
| Supabase Realtime | WebSocket-based live message delivery |
| Supabase Edge Functions | Serverless functions (Deno runtime) |

### Media and Camera

| Library | Purpose |
|---|---|
| expo-camera | Inline camera capture |
| expo-image-picker | Photo and video selection from gallery |
| expo-image-manipulator | Image compression and manipulation |
| expo-media-library | Gallery access and media saving |
| expo-av | Video playback |
| react-native-view-shot | Message export as images |
| expo-screen-capture | Screenshot and recording prevention |

### Networking and Storage

| Library | Purpose |
|---|---|
| @supabase/supabase-js | Supabase client |
| @react-native-async-storage/async-storage | Local key-value storage |
| @react-native-community/netinfo | Network connectivity detection |
| expo-file-system | Local file operations and media caching |
| base64-arraybuffer | Binary data encoding for uploads |

### Other

| Library | Purpose |
|---|---|
| react-native-qrcode-svg | QR code generation for room sharing |
| expo-clipboard | Copy-to-clipboard support |
| expo-haptics | Haptic feedback on mobile |
| expo-linking | URL handling and deep linking |
| expo-web-browser | In-app browser for external links |
| react-native-webview | Paystack payment WebView |
| react-native-svg | SVG rendering |

---

## Project Structure

```
manonym/
├── app/                          # Expo Router pages (file-based routing)
│   ├── _layout.tsx               # Root layout with Stack navigator
│   ├── +not-found.tsx            # 404 fallback screen
│   ├── open.tsx                  # Browser-based home screen
│   ├── payment.tsx               # Premium subscription payment flow
│   ├── (tabs)/                   # Tab navigation group
│   │   ├── _layout.tsx           # Tab bar configuration
│   │   ├── index.tsx             # Home tab (rooms list / landing page)
│   │   └── settings.tsx          # Settings tab
│   ├── chat/
│   │   └── [id].tsx              # Chat room screen (dynamic route)
│   ├── join/
│   │   └── [code].tsx            # Deep link handler for room invites
│   └── legal/
│       ├── privacy.tsx           # Privacy policy
│       ├── terms.tsx             # Terms of service
│       └── refund.tsx            # Refund policy
├── components/                   # Reusable UI components
│   ├── landing/                  # Landing page components (web)
│   │   ├── LandingPage.tsx       # Landing page container
│   │   ├── HeroSection.tsx       # Hero with animated glow effects
│   │   ├── FeaturesSection.tsx   # Feature cards grid
│   │   ├── StepsSection.tsx      # How-it-works steps
│   │   ├── FloatingNavbar.tsx    # Sticky navigation bar
│   │   └── LandingFooter.tsx     # Footer with legal links
│   ├── HomeScreen.tsx            # Mobile home screen (rooms list)
│   ├── DrawingCanvas.tsx         # Freehand drawing on media
│   ├── ErrorBoundary.tsx         # Error boundary wrapper
│   ├── GifPicker.tsx             # GIPHY search and selection
│   ├── ImageCropEditor.tsx       # Image cropping interface
│   ├── InlineCameraView.tsx      # In-chat camera capture
│   ├── MediaEditor.tsx           # Pre-send media editing
│   ├── MediaMessage.tsx          # Media display in chat bubbles
│   ├── MediaPickerModal.tsx      # Media source selection modal
│   ├── MediaPreview.tsx          # Media preview before sending
│   ├── MediaStickerPicker.tsx    # Sticker overlay on media
│   ├── MediaViewer.tsx           # Full-screen media viewer
│   ├── MessageContent.tsx        # Message text and metadata rendering
│   ├── PhoneGallery.tsx          # Native photo library browser
│   ├── QRCodeModal.tsx           # QR code display for room sharing
│   ├── ReactionPicker.tsx        # Emoji reaction selector
│   ├── ScreenshotWrapper.tsx     # Screenshot protection wrapper
│   ├── ShareableMessage.tsx      # Message export as image
│   ├── SplashScreen.tsx          # Animated loading screen
│   ├── StickerPicker.tsx         # Sticker browser and selector
│   ├── TextOverlay.tsx           # Text overlay editor for media
│   ├── VideoTrimmer.tsx          # Video trimming interface
│   ├── WaitlistModal.tsx         # Pre-launch email signup
│   └── WebAdBanner.tsx           # Ad banner for free tier
├── lib/                          # Business logic and services
│   ├── supabase.ts               # Supabase client singleton
│   ├── database.ts               # Database CRUD operations and queries
│   ├── sessionManager.ts         # Anonymous session ID management
│   ├── mediaService.ts           # Media upload, compression, and storage
│   ├── mediaCacheService.ts      # Local media caching and storage management
│   ├── gifCacheService.ts        # GIPHY result caching
│   ├── offlineService.ts         # Network connectivity detection
│   ├── syncManager.ts            # Offline message sync on reconnect
│   ├── messageQueue.ts           # Offline message queue
│   ├── subscriptionService.ts    # Premium subscription status checking
│   ├── paystackService.ts        # Paystack payment integration
│   ├── lastViewedService.ts      # Unread message and last-viewed tracking
│   ├── localStorageService.ts    # Persistent user preferences
│   ├── permissionsService.ts     # Camera, gallery, microphone permissions
│   ├── rateLimitService.ts       # Server-side rate limiting
│   ├── toast.ts                  # Web toast notifications
│   └── useSEO.ts                 # Page metadata for web SEO
├── hooks/                        # Custom React hooks
│   ├── useFrameworkReady.ts      # Required framework initialization hook
│   └── useScreenshotProtection.ts # Screenshot prevention hook
├── types/                        # TypeScript type definitions
│   └── database.ts               # Supabase database types
├── supabase/                     # Supabase backend
│   ├── migrations/               # Database migration files (15 total)
│   └── functions/                # Edge functions (Deno)
│       ├── cleanup-messages/     # Expired content cleanup
│       ├── verify-payment/       # Paystack webhook handler
│       └── giphy-proxy/          # GIPHY API proxy
├── assets/                       # Static assets (icons, images)
├── public/                       # Web public assets (robots.txt, sitemap, ads.txt)
├── scripts/                      # Build scripts
│   └── inject-seo.js            # Post-build SEO meta tag injection
├── android/                      # Android native configuration
├── app.json                      # Expo configuration
├── package.json                  # Dependencies and scripts
├── tsconfig.json                 # TypeScript configuration
├── metro.config.js               # Metro bundler configuration
├── babel.config.js               # Babel configuration
└── netlify.toml                  # Netlify deployment configuration
```

---

## Getting Started

### Prerequisites

- Node.js 18+ (LTS recommended)
- npm 9+ or yarn 1.22+
- Expo CLI (installed globally or via npx)
- A Supabase project (for backend services)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd manonym

# Install dependencies
npm install
```

### Environment Configuration

Create a `.env` file in the project root with the following variables:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY=your_paystack_public_key
PAYSTACK_SECRET_KEY=your_paystack_secret_key
GIPHY_API_KEY=your_giphy_api_key
```

### Database Setup

Run all migration files located in `supabase/migrations/` against your Supabase project in chronological order. Migrations handle table creation, RLS policies, storage buckets, realtime configuration, and cleanup functions.

### Development Commands

```bash
# Start Expo development server
npm run dev

# Type checking
npm run typecheck

# Linting
npm run lint

# Build for web (with SEO injection)
npm run build:web

# Build for Android
npm run android

# Build for iOS
npm run ios
```

### Platform Testing

**Web**: Press `w` after starting the dev server. Most features work except screenshot protection (native only) and camera (requires device).

**Mobile (Expo Go)**: Scan the QR code with the Expo Go app. Basic features work, but screenshot protection, ads, and some native modules require a development build.

**Mobile (Development Build)**:
```bash
npm install -g eas-cli
eas build --profile development --platform android
eas build --profile development --platform ios
```

---

## Database Schema

### Tables

#### `chat_rooms`
Stores chat room configuration and expiration metadata.

| Column | Type | Description |
|---|---|---|
| id | uuid (PK) | Unique room identifier |
| room_code | text (unique) | 6-character alphanumeric room code |
| message_expiration_hours | integer | How long messages persist (6-72 hours) |
| creator_session_id | text | Anonymous session ID of room creator |
| expires_at | timestamptz | When the room itself expires |
| created_at | timestamptz | Room creation timestamp |

#### `messages`
Stores chat messages with automatic expiration.

| Column | Type | Description |
|---|---|---|
| id | uuid (PK) | Unique message identifier |
| room_id | uuid (FK) | Reference to chat_rooms |
| session_id | text | Anonymous sender identifier |
| content | text (nullable) | Message text content |
| media_url | text (nullable) | URL to uploaded media file |
| media_type | text (nullable) | Media type: image, video, gif, sticker |
| reply_to_id | uuid (nullable) | Self-reference for threaded replies |
| expires_at | timestamptz | Auto-delete timestamp |
| created_at | timestamptz | Message creation timestamp |

#### `message_reactions`
Stores emoji reactions on messages with one-reaction-per-emoji-per-user constraint.

| Column | Type | Description |
|---|---|---|
| id | uuid (PK) | Unique reaction identifier |
| message_id | uuid (FK) | Reference to messages |
| session_id | text | Anonymous reactor identifier |
| emoji | text | The emoji used |
| created_at | timestamptz | Reaction timestamp |

Unique constraint on `(message_id, session_id, emoji)`.

#### `premium_subscriptions`
Tracks premium payment status and verification.

| Column | Type | Description |
|---|---|---|
| id | uuid (PK) | Unique subscription identifier |
| session_id | text | Device session identifier |
| payment_reference | text (unique) | Paystack payment reference |
| amount | integer | Payment amount in kobo |
| status | text | Payment status: pending, success, failed |
| payment_email | text (nullable) | Customer email from Paystack |
| metadata | jsonb | Additional payment metadata |
| verified_at | timestamptz (nullable) | When payment was verified |
| created_at | timestamptz | Record creation timestamp |

#### `ad_tracking`
Monitors ad display frequency per user session.

| Column | Type | Description |
|---|---|---|
| id | uuid (PK) | Unique tracking identifier |
| session_id | text | Device session identifier |
| room_id | uuid | Reference to chat_rooms |
| messages_read_count | integer | Messages read since last ad |
| last_ad_shown_at | timestamptz (nullable) | Last ad display time |
| updated_at | timestamptz | Last update timestamp |

#### `last_viewed_messages`
Tracks the last message each user viewed in each room for unread badge calculations.

| Column | Type | Description |
|---|---|---|
| id | uuid (PK) | Unique record identifier |
| session_id | text | Device session identifier |
| room_id | uuid (FK) | Reference to chat_rooms |
| last_message_id | uuid (nullable) | Last viewed message reference |
| last_viewed_at | timestamptz | When user last viewed the room |
| created_at | timestamptz | Record creation timestamp |
| updated_at | timestamptz | Last update timestamp |

#### `waitlist`
Pre-launch email signups collected through the waitlist modal.

| Column | Type | Description |
|---|---|---|
| id | uuid (PK) | Unique entry identifier |
| name | text | Subscriber name |
| email | text (unique) | Subscriber email |
| created_at | timestamptz | Signup timestamp |

### Row Level Security

All tables have RLS enabled. Policies enforce:

- Public read access for active room and message data
- Session-based write permissions (users can only create/modify their own data)
- Automatic inaccessibility of expired content
- Authenticated insert for waitlist entries

### Storage

#### `chat-media` Bucket
Stores uploaded images and videos.

- Public read access (anyone with the URL can view)
- Authenticated upload (any session can upload)
- Automatic deletion when associated messages expire
- Size limits enforced at the application level

### Database Functions

- **`generate_room_code()`** -- Generates unique 6-character alphanumeric room codes
- **`delete_expired_messages()`** -- Server-side cleanup of expired messages and associated storage files

---

## Edge Functions

Three Deno-based edge functions are deployed on Supabase:

### `cleanup-messages`
Runs periodically to permanently remove expired content.

- Finds all expired messages and rooms
- Deletes associated media files from the `chat-media` storage bucket
- Removes expired message records from the database
- Cleans up orphaned room data

Can be triggered manually or scheduled via pg_cron, GitHub Actions, or an external cron service.

### `verify-payment`
Handles Paystack payment webhooks for premium subscriptions.

- Receives webhook callbacks from Paystack on successful charges
- Verifies payment authenticity against the Paystack API
- Updates the `premium_subscriptions` table with verified status
- Stores payment reference, amount, customer email, and metadata

Supports both GET (direct verification) and POST (webhook) requests.

### `giphy-proxy`
Proxies GIPHY API requests to keep the API key server-side.

- Supports trending and search endpoints
- Configurable result limit and content rating
- Returns GIPHY results without exposing the API key to clients

---

## Landing Page

The web version displays a responsive, animated landing page instead of the mobile home screen. It consists of:

1. **Floating Navbar** -- Sticky navigation bar that appears after scrolling past 120px. Includes the Manonym logo, a "Use in Browser" link, and a download CTA. Semi-transparent with backdrop blur.

2. **Hero Section** -- Main headline ("Private conversations. Zero footprint.") with an animated "100% Anonymous" badge, mouse-tracking glow effect on desktop, and three CTAs: Download for iOS, Get on Android, and Use in Browser.

3. **Features Section** -- "Built for Privacy" heading with a responsive grid of 6 feature cards (Zero Identity, Self-Destructing, Screenshot Blocking, End-to-End Private, Real-Time Sync, Cross-Platform). Cards animate in on scroll and include hover effects with scale and border transitions. A mouse-tracking glow overlay follows the cursor across the section.

4. **Steps Section** -- "How It Works" heading with 3 numbered step cards explaining the room creation, code sharing, and chatting flow. Includes a CTA banner at the bottom with download buttons.

5. **Footer** -- Brand description, legal links (Privacy Policy, Terms of Service, Refund Policy), and copyright notice.

All card animations replay every time the section scrolls into view, not just on the first load.

---

## Deep Linking

Manonym supports deep linking for seamless room sharing across platforms.

### URL Format

```
https://manonym.buzz/join/<room-code>
```

### Behavior

- **App installed (mobile)**: Opens the room directly in the native app
- **App not installed (mobile)**: Redirects to the appropriate app store (iOS/Android)
- **Web browser**: Redirects to the web chat interface

### Configuration

- **iOS**: Universal Links via Associated Domains (`applinks:yourdomain.com`)
- **Android**: Intent Filters with auto-verification for `yourdomain.com/join/*`
- **Custom scheme**: `anonymchat://chat/<room-code>`

See [DEEP_LINK_SETUP.md](DEEP_LINK_SETUP.md) for the complete domain configuration guide including Apple App Site Association and Android Asset Links setup.

---

## Payment Integration

### Paystack (Current Implementation)

Manonym uses Paystack for one-time premium upgrade payments.

**Flow:**
1. User taps "Upgrade to Premium" in settings
2. Payment screen opens with a Paystack WebView
3. User completes payment through Paystack
4. Paystack sends a webhook to the `verify-payment` edge function
5. Edge function verifies the payment and updates subscription status
6. Premium features activate immediately

**Testing:**
- Use Paystack test keys during development
- Test card number: `4084 0840 8408 4081`
- Any CVV and any future expiry date

**Production:**
- Replace test keys with live keys in environment variables
- Configure the webhook URL in the Paystack dashboard to point to your `verify-payment` edge function
- Select the `charge.success` event

### Alternative: RevenueCat (Mobile App Stores)

For App Store and Google Play in-app purchases, RevenueCat is the recommended solution. It requires native code and must be configured outside of Expo Go. See the [RevenueCat Expo guide](https://www.revenuecat.com/docs/getting-started/installation/expo) for setup instructions.

---

## Deployment

### Web

```bash
# Build optimized web bundle with SEO meta tags
npm run build:web

# Output: dist/
```

Deploy the `dist/` folder to any static hosting provider:

- **Netlify**: Configuration included in `netlify.toml`
- **Vercel**: `vercel --prod`
- **Any static host**: Upload `dist/`, enable HTTPS, configure custom domain

Set the following environment variables on your hosting provider:
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`

### Mobile

```bash
# Install EAS CLI
npm install -g eas-cli

# Build for Android (production)
eas build --platform android --profile production

# Build for iOS (production)
eas build --platform ios --profile production

# Submit to stores
eas submit --platform android
eas submit --platform ios
```

**Requirements:**
- Expo account (expo.dev)
- Apple Developer Account ($99/year) for iOS
- Google Play Console ($25 one-time) for Android

### Backend

Edge functions are deployed via the Supabase MCP tools or dashboard. Database migrations should be applied in chronological order to the production Supabase project.

Set up a recurring job (pg_cron, GitHub Actions, or external cron) to trigger the `cleanup-messages` edge function periodically (recommended: hourly).

---

## Troubleshooting

### Build Errors
- Clear cache: `rm -rf node_modules && npm install`
- Verify Node.js 18+ is installed
- Run `npm run typecheck` to identify type issues

### Supabase Connection Issues
- Verify `.env` contains the correct Supabase URL and anon key
- Check that RLS policies allow the intended access patterns
- Test queries directly in Supabase Studio

### Media Upload Failures
- Confirm the `chat-media` storage bucket exists and is configured
- Verify the bucket allows public reads
- Check file size limits at the application level

### Offline Mode Issues
- Verify NetInfo correctly detects network state
- Check that AsyncStorage is accessible on the platform
- Test the message queue processing logic in `syncManager.ts`

### Screenshot Protection Not Working
- Requires a native development build (does not work in Expo Go or web)
- Android: Check `MainActivity.kt` for FLAG_SECURE implementation
- iOS: Verify screen capture prevention configuration

### Deep Links Not Working
- Verify domain association files are served at `/.well-known/`
- Check `app.json` for correct `associatedDomains` and `intentFilters`
- See [DEEP_LINK_SETUP.md](DEEP_LINK_SETUP.md) for complete configuration

---

## Migrations

The project includes 15 database migrations in `supabase/migrations/`:

| Migration | Description |
|---|---|
| `create_anonymous_chat_schema` | Core tables: chat_rooms, messages, subscriptions, ad_tracking with RLS |
| `create_storage_buckets` | Media storage bucket configuration |
| `enable_realtime_messages` | PostgreSQL realtime subscriptions for messages |
| `add_payment_tracking` | Premium subscriptions table with payment verification |
| `add_room_expiration` | Room expiration column and cleanup indexes |
| `add_reactions_and_replies` | Message reactions table and reply threading |
| `add_automatic_room_cleanup` | Scheduled deletion of expired rooms |
| `add_storage_cleanup_trigger` | Trigger to delete media when messages expire |
| `add_last_viewed_messages` | Unread message tracking per user per room |
| `fix_storage_delete_function` | Storage deletion function corrections |
| `enable_realtime_reactions` | Realtime subscriptions for reaction updates |
| `create_waitlist_table` | Pre-launch email waitlist |
| `add_server_side_rate_limiting` | Rate limiting at the database level |
| `fix_storage_delete_trigger` | Storage trigger corrections |
| `disable_storage_delete_trigger` | Disable problematic storage triggers |

---

## Code Style

- TypeScript strict mode with no implicit any
- Functional components with hooks for all React code
- `StyleSheet.create` for all styling (no CSS-in-JS libraries)
- One component per file with related helpers in the same file
- Business logic separated from UI components into `/lib` services
- Files kept under 300 lines where practical

---

## License

Proprietary -- All rights reserved.

---

Built with Expo and Supabase.
