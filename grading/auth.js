/**
 * Shared login helper for backendChecks.js and frontendChecks.js.
 *
 * POST /auth/login and POST /auth/refresh sit behind the SAME IP-based
 * brute-force limiter as every other client of this API (5 attempts per 15
 * minutes by default - see backend/src/middlewares/rateLimiter.js). A
 * single `npm run self-check` run needs three identities (Admin, Agent,
 * Requester) in BOTH backendChecks.js and frontendChecks.js - six fresh
 * logins in one run, or even three logins on two runs within 15 minutes,
 * would trip that limiter and lock the student out of their own grading
 * tool, not just the app. This module caches a valid token per role
 * in-process (shared across both check modules within one run) and on
 * disk (shared across runs), only ever spending a real login/refresh
 * attempt when the cached access token has actually gone stale.
 */
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { fileURLToPath } from 'url';
import * as config from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const TOKENS_FILE = path.join(__dirname, '.tokens.json');
// Access tokens are valid for 15 minutes (JWT_EXPIRES_IN); cache for a bit
// less than that so a token is never used right up against real expiry.
const CACHE_TTL_MS = 12 * 60 * 1000;

const memoryCache = new Map();

// getAuth() is called concurrently for Admin/Agent/Requester (Promise.all in
// both check modules). Each call's disk write is a read-modify-write over
// the SAME file; without serializing them, two concurrent writers can each
// read the file before the other has written, then the second writer's
// save clobbers the first's role entry entirely. Queuing the read-modify-
// write step (not the network call itself, which stays concurrent) fixes
// that without losing any of the caching benefit.
let ioChain = Promise.resolve();
function withDiskLock(fn) {
  const run = ioChain.then(fn, fn);
  ioChain = run.catch(() => {});
  return run;
}

function readDiskCache() {
  try {
    return JSON.parse(fs.readFileSync(TOKENS_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function writeDiskCache(cache) {
  try {
    fs.writeFileSync(TOKENS_FILE, JSON.stringify(cache, null, 2));
  } catch {
    // Best-effort only - worst case, the next call just logs in again.
  }
}

function anonClient() {
  return axios.create({ baseURL: config.API_BASE_URL, timeout: 8000, validateStatus: () => true });
}

async function passwordLogin(email, password) {
  const res = await anonClient().post('/auth/login', { email, password });
  if (res.status !== 200 || !res.data?.data?.accessToken) return null;
  return res.data.data; // { accessToken, refreshToken, user }
}

async function refreshLogin(refreshToken) {
  const res = await anonClient().post('/auth/refresh', { refreshToken });
  if (res.status !== 200 || !res.data?.data?.accessToken) return null;
  return res.data.data; // { accessToken, refreshToken }
}

/**
 * Returns `{ accessToken, refreshToken, user }` for the given seeded role,
 * or `null` if no valid credentials could be obtained at all (missing
 * seed data, backend unreachable, etc). Never spends more than one
 * login/refresh HTTP call per role per ~12 minutes.
 */
async function getAuth(role) {
  const now = Date.now();

  const cachedInMemory = memoryCache.get(role);
  if (cachedInMemory && cachedInMemory.expiresAt > now) {
    return cachedInMemory;
  }

  const disk = readDiskCache();
  const cachedOnDisk = disk[role];

  let auth = null;
  if (cachedOnDisk && cachedOnDisk.expiresAt > now) {
    auth = cachedOnDisk;
  } else if (cachedOnDisk?.refreshToken) {
    const refreshed = await refreshLogin(cachedOnDisk.refreshToken);
    if (refreshed) {
      auth = { ...refreshed, user: cachedOnDisk.user, expiresAt: now + CACHE_TTL_MS };
    }
  }

  if (!auth) {
    const { email, password } = config.SEEDED_USERS[role];
    const fresh = await passwordLogin(email, password);
    if (!fresh) return null;
    auth = { ...fresh, expiresAt: now + CACHE_TTL_MS };
  }

  memoryCache.set(role, auth);

  await withDiskLock(() => {
    // Re-read here, inside the lock, so we merge into whatever the most
    // recent queued writer (e.g. another role logging in concurrently)
    // just saved, instead of the possibly-stale `disk` snapshot read above.
    const latest = readDiskCache();
    latest[role] = auth;
    writeDiskCache(latest);
  });

  return auth;
}

export { getAuth };
