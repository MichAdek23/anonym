# AdMob Integration Guide

## Current Setup

Your anonymous chat app now has Google AdMob fully integrated with your banner ad unit ID.

### Configuration

**Ad Unit ID:** `ca-app-pub-9427942116395472/4625761125`

**Files Modified:**
- `app.json` - AdMob plugin configuration
- `app/_layout.tsx` - AdMob initialization on app start
- `app/ad-modal.tsx` - Banner ad display in modal
- `lib/admob.ts` - AdMob utilities and constants
- `metro.config.js` - Web build configuration to exclude native modules

### How It Works

1. **Initialization**: AdMob SDK initializes automatically when the app starts (native platforms only)
2. **Ad Display**: Banner ads appear in the ad modal every 10 minutes or after 200 messages
3. **Platform Support**: Ads only display on iOS and Android; web shows a placeholder
4. **Premium Bypass**: Users with premium subscription don't see ads

## Testing on Mobile Devices

### For Development Testing

To test ads on real devices, you need to create a native build:

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure EAS
eas build:configure

# Create development build for Android
eas build --profile development --platform android

# Create development build for iOS
eas build --profile development --platform ios
```

### Important Notes

- **Expo Go doesn't support AdMob** - You must create a development build
- **Test Ads**: During development, AdMob will automatically show test ads
- **Production Ads**: Real ads will show once your AdMob account is approved and app is published

## AdMob App ID

You need to replace the placeholder App ID in `app.json` with your actual AdMob App ID:

**Current (Placeholder):**
```json
"googleMobileAdsAppId": "ca-app-pub-9427942116395472~1234567890"
```

**How to find your App ID:**
1. Go to [AdMob Console](https://apps.admob.com/)
2. Select your app
3. Click "App settings"
4. Copy the App ID (format: `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`)

**Update in `app.json`:**
```json
{
  "expo": {
    "ios": {
      "config": {
        "googleMobileAdsAppId": "YOUR_ACTUAL_APP_ID_HERE"
      }
    },
    "android": {
      "config": {
        "googleMobileAdsAppId": "YOUR_ACTUAL_APP_ID_HERE"
      }
    },
    "plugins": [
      [
        "react-native-google-mobile-ads",
        {
          "androidAppId": "YOUR_ACTUAL_APP_ID_HERE",
          "iosAppId": "YOUR_ACTUAL_APP_ID_HERE"
        }
      ]
    ]
  }
}
```

## Additional Ad Units

If you want to add more ad types (interstitial, rewarded, etc.), you can add them to `lib/admob.ts`:

```typescript
export const AD_UNITS = {
  banner: 'ca-app-pub-9427942116395472/4625761125',
  interstitial: 'YOUR_INTERSTITIAL_AD_UNIT_ID',
  rewarded: 'YOUR_REWARDED_AD_UNIT_ID',
};
```

Then use them in your components:

```typescript
import { AD_UNITS } from '@/lib/admob';

// For interstitial ads
<InterstitialAd unitId={AD_UNITS.interstitial} />
```

## Revenue Tracking

AdMob provides detailed analytics in your [AdMob Console](https://apps.admob.com/):
- Impressions
- Click-through rate (CTR)
- Estimated earnings
- eCPM (effective cost per mille)

## Troubleshooting

### Ads Not Showing

1. **Check Platform**: Ads only work on native builds (iOS/Android), not Expo Go or web
2. **Wait for Approval**: New AdMob accounts may take 24-48 hours for approval
3. **Check Ad Unit**: Verify the ad unit ID is correct in your AdMob dashboard
4. **Test Ads**: Use test ad units during development

### Build Errors

If you encounter build errors:
1. Clear Metro bundler cache: `npx expo start --clear`
2. Reinstall dependencies: `rm -rf node_modules && npm install`
3. Check that `metro.config.js` is properly configured

### Web Build Issues

The metro config excludes `react-native-google-mobile-ads` from web builds to prevent import errors. If you remove `metro.config.js`, web builds will fail.

## Best Practices

1. **Don't Spam Users**: Current setup (10 mins or 200 messages) is reasonable
2. **Offer Premium**: ₹2,000 one-time payment removes ads forever
3. **Monitor Performance**: Check AdMob dashboard regularly for ad performance
4. **Test Frequently**: Test on real devices before releasing updates
5. **Respect Privacy**: App already uses `requestNonPersonalizedAdsOnly` for GDPR compliance

## Support

- [AdMob Documentation](https://developers.google.com/admob)
- [React Native Google Mobile Ads](https://github.com/invertase/react-native-google-mobile-ads)
- [Expo Development Builds](https://docs.expo.dev/develop/development-builds/introduction/)
