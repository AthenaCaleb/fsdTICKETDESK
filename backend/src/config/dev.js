import base from './env.js';

// Development-specific overrides layered on top of the shared env config.
export default {
  ...base,
  logLevel: base.logLevel || 'debug',
  cors: {
    origin: base.frontendOrigin,
    credentials: true,
  },
  trustProxy: false,
};
