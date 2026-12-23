// The "/pillpal" path is only for GitHub Pages. In an iPhone build it would create a folder
// that collides with the app's own "PillPal" program file, so it is set by build:web alone.
//
// PILLPAL_VERSION and PILLPAL_VERSION_CODE build a deliberately old copy of the Android app,
// to test that it finds and installs a newer release.
module.exports = ({ config }) => ({
  ...config,
  ...(process.env.PILLPAL_VERSION ? { version: process.env.PILLPAL_VERSION } : {}),
  ...(process.env.PILLPAL_VERSION_CODE
    ? { android: { ...config.android, versionCode: Number(process.env.PILLPAL_VERSION_CODE) } }
    : {}),
  ...(process.env.PILLPAL_BASE_URL
    ? { experiments: { ...config.experiments, baseUrl: process.env.PILLPAL_BASE_URL } }
    : {}),
});
