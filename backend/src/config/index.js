import env from './env.js';
import devConfig from './dev.js';
import prodConfig from './prod.js';

// Single entry point the rest of the app imports from. Picks the
// environment-specific config module so dev/prod behavior differences
// (trust proxy, log level, etc.) live in one place instead of scattered
// `if (nodeEnv === 'production')` checks.
const config = env.nodeEnv === 'production' ? prodConfig : devConfig;

export default config;
