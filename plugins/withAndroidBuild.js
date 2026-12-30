const { withGradleProperties } = require('expo/config-plugins');

const PROPERTIES = {
  // Off in Expo's Android template; without it, moving stickers stand still.
  'expo.webp.animated': 'true',
  // Obfuscates the Java and Kotlin code and drops what the app never uses. Bundles for
  // Google Play carry the mapping file that makes crash reports readable again.
  'android.enableMinifyInReleaseBuilds': 'true',
  'android.enableShrinkResourcesInReleaseBuilds': 'true',
};

module.exports = (config) =>
  withGradleProperties(config, (result) => {
    result.modResults = result.modResults.filter(
      (item) => !(item.key in PROPERTIES),
    );
    for (const [key, value] of Object.entries(PROPERTIES))
      result.modResults.push({ type: 'property', key, value });
    return result;
  });
