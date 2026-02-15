# Well-Known Directory

This directory contains example configuration files needed for deep linking.

## Files to Deploy

When you deploy your web app, you need to host these files at your domain root:

### For iOS Universal Links

**File:** `apple-app-site-association` (no extension!)

**Location:**
- `https://yourdomain.com/.well-known/apple-app-site-association`
- `https://yourdomain.com/apple-app-site-association`

**Setup:**
1. Copy `apple-app-site-association.example`
2. Rename to `apple-app-site-association` (remove .example)
3. Replace `TEAMID` with your Apple Developer Team ID
4. Upload to your web server

### For Android App Links

**File:** `assetlinks.json`

**Location:**
- `https://yourdomain.com/.well-known/assetlinks.json`

**Setup:**
1. Copy `assetlinks.json.example`
2. Rename to `assetlinks.json` (remove .example)
3. Replace `YOUR_APP_SHA256_FINGERPRINT_HERE` with your actual SHA256 fingerprint
4. Upload to your web server

To get your SHA256 fingerprint:
```bash
keytool -list -v -keystore YOUR_KEYSTORE.keystore
```

## Important Notes

- All files must be served over HTTPS
- Files must have `Content-Type: application/json`
- iOS file has NO extension
- Android file has .json extension
- Both files should be accessible without authentication

## Testing

### iOS
https://search.developer.apple.com/appsearch-validation-tool/

### Android
https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://yourdomain.com

See the main DEEP_LINK_SETUP.md file for complete instructions.
