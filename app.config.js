// The "/pillpal" path is only for GitHub Pages. In an iPhone build it would create a folder
// that collides with the app's own "PillPal" program file, so it is set by build:web alone.
module.exports = ({ config }) =>
  process.env.PILLPAL_BASE_URL
    ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.PILLPAL_BASE_URL } }
    : config;
