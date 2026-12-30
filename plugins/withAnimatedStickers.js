const { withGradleProperties } = require('expo/config-plugins');

/** Animated WebP is off in Expo's Android template; without it, moving stickers stand still. */
module.exports = (config) =>
  withGradleProperties(config, (result) => {
    const key = 'expo.webp.animated';
    result.modResults = result.modResults.filter((item) => item.key !== key);
    result.modResults.push({ type: 'property', key, value: 'true' });
    return result;
  });
