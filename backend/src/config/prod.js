import base from './env.js';

// Production-specific overrides. Notably: trust the first proxy hop (for
// correct client IPs behind a load balancer/reverse proxy, which the auth
// rate limiter depends on) and never leak stack traces.
export default {
  ...base,
  cors: {
    origin: base.frontendOrigin,
    credentials: true,
  },
  trustProxy: 1,
};
