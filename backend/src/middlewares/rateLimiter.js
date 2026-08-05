import rateLimit from 'express-rate-limit';
import config from '../config/index.js';
import { fail } from '../utils/response.js';

/**
 * IP-based brute-force protection on auth endpoints only (not the whole
 * API - a global limit would throttle legitimate ticket traffic). This is
 * deliberately separate from the account-level lockout in authService
 * (failedLoginAttempts/lockUntil on the User model): this limiter stops a
 * single IP hammering many accounts, the account lockout stops many IPs
 * hammering one account. Responds through the shared error format with 429
 * rather than express-rate-limit's default plaintext body.
 */
// Disabled under test: Jest integration tests deliberately send bursts of
// requests (e.g. to exercise account lockout) against a single shared app
// instance/IP, which would otherwise trip this limiter and make test
// outcomes depend on execution order. Rate-limit behavior itself is
// verified manually/via Postman per CLAUDE.md section 18.
export const authRateLimiter =
  config.nodeEnv === 'test'
    ? (req, res, next) => next()
    : rateLimit({
        windowMs: config.authRateLimit.windowMinutes * 60 * 1000,
        max: config.authRateLimit.maxAttempts,
        standardHeaders: true,
        legacyHeaders: false,
        handler: (req, res) => {
          fail(
            res,
            429,
            `Too many login attempts. Try again in ${config.authRateLimit.windowMinutes} minutes.`
          );
        },
      });
