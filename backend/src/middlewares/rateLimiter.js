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

// TODO(STUDENT): Build a second rate limiter, this time for ticket
// creation (POST /api/tickets), and wire it into
// routes/ticketRoutes.js's POST '/' route (it isn't wired in anywhere
// yet - this export exists but nothing currently imports it).
// Pattern to follow: authRateLimiter immediately above is the exact
// shape to copy - same test-mode no-op guard, same rateLimit({...})
// options shape, same fail() call in the handler. Pick your own
// window/max (e.g. 20 tickets per 15 minutes per IP is reasonable) via
// new config values, or hardcode reasonable numbers directly here to
// start.
// Why this matters: right now nothing stops a single client from
// scripting hundreds of ticket-creation requests in a loop.
// Test it: script 25+ rapid POST /api/tickets requests from the same IP -
// once wired in, requests beyond your configured max should get a 429
// with the shared error format, the same way excess login attempts do.
export const ticketCreateRateLimiter =
  config.nodeEnv === 'test'
    ? (req, res, next) => next()
    : rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 20,
        standardHeaders: true,
        legacyHeaders: false,
        handler: (req, res) => {
          fail(
            res,
            429,
            'Too many tickets created from this IP. Try again in 15 minutes.'
          );
        },
      });
