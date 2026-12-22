/**
 * Extends app.json with values that must not be committed.
 * GOOGLE_MAPS_ANDROID_API_KEY comes from .env locally and from EAS environment
 * variables in cloud builds. Without it the app ships with the simple fallback map
 * instead of crashing on the native Google map.
 */
module.exports = ({ config }) => {
  const mapsKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY;
  const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (process.env.EAS_BUILD_PROFILE === 'production' && (!apiUrl || !/^https:\/\//.test(apiUrl))) {
    throw new Error('Production builds require EXPO_PUBLIC_API_URL to be an HTTPS URL.');
  }
  return {
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      ...(mapsKey ? [['react-native-maps', { androidGoogleMapsApiKey: mapsKey }]] : []),
    ],
    extra: { ...config.extra, googleMapsEnabled: Boolean(mapsKey) },
  };
};
