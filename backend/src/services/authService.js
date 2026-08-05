import crypto from 'crypto';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';

/**
 * Refresh tokens are hashed with SHA-256, not bcrypt. bcrypt silently
 * truncates its input to 72 bytes, and these JWTs run well past that -
 * two different refresh tokens sharing a 72-byte prefix (e.g. same header
 * + same claims up to where the random `jti` appears) would hash IDENTICALLY
 * under bcrypt, defeating rotation entirely. bcrypt's slow, salted hashing
 * exists to resist brute-forcing low-entropy human passwords; a refresh
 * token is already a long random secret, so a fast fixed-length digest is
 * both correct and sufficient here.
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Signs a fresh access/refresh pair and persists the refresh token's hash
 * on the user (never the raw token) via an atomic update, not a full
 * document .save() - `passwordHash` is select:false, so a loaded user
 * missing that field would fail schema validation on .save(). updateOne
 * sidesteps that entirely and is also safe under concurrent logins.
 */
async function issueTokenPair(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const refreshTokenHash = hashToken(refreshToken);

  await User.updateOne({ _id: user._id }, { $set: { refreshTokenHash } });

  return { accessToken, refreshToken };
}

/**
 * Account-level lockout, independent of the IP-based rate limiter on the
 * route (middlewares/rateLimiter.js). Five consecutive bad passwords for
 * THIS account locks it for accountLock.durationMinutes, regardless of how
 * many different IPs the attempts came from - closing the gap a purely
 * IP-based limiter leaves open against a distributed/credential-stuffing
 * attack targeting one account.
 */
export async function login(email, password) {
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+passwordHash +failedLoginAttempts +lockUntil'
  );

  if (!user) {
    // Deliberately the same message as a wrong password - don't leak
    // whether an email exists in the system.
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (user.isLocked()) {
    const minutesLeft = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
    throw ApiError.locked(
      `Account locked due to too many failed login attempts. Try again in ${minutesLeft} minute(s).`
    );
  }

  const matches = await user.comparePassword(password);
  if (!matches) {
    const attempts = user.failedLoginAttempts + 1;
    const update = { failedLoginAttempts: attempts };

    if (attempts >= config.accountLock.maxAttempts) {
      update.lockUntil = new Date(Date.now() + config.accountLock.durationMinutes * 60 * 1000);
      update.failedLoginAttempts = 0;
      logger.warn(`Account locked after ${attempts} failed login attempts: ${user.email}`);
    }

    await User.updateOne({ _id: user._id }, { $set: update });
    throw ApiError.unauthorized('Invalid email or password');
  }

  await User.updateOne({ _id: user._id }, { $set: { failedLoginAttempts: 0, lockUntil: null } });

  const { accessToken, refreshToken } = await issueTokenPair(user);
  return { accessToken, refreshToken, user: user.toSafeObject() };
}

/**
 * Rotates the refresh token on every use: the presented token is verified
 * against the stored hash, then immediately replaced. If a refresh token is
 * ever presented that doesn't match the currently stored hash (e.g. an
 * older, already-rotated token - a signal of possible theft/replay), the
 * stored hash is cleared, forcing a fresh login rather than silently
 * accepting it.
 */
export async function refresh(rawRefreshToken) {
  let payload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  if (payload.type !== 'refresh') {
    throw ApiError.unauthorized('Token is not a refresh token');
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash) {
    throw ApiError.unauthorized('Refresh token has been revoked');
  }

  const presentedHash = Buffer.from(hashToken(rawRefreshToken));
  const storedHash = Buffer.from(user.refreshTokenHash);
  const matches = presentedHash.length === storedHash.length && crypto.timingSafeEqual(presentedHash, storedHash);
  if (!matches) {
    await User.updateOne({ _id: user._id }, { $set: { refreshTokenHash: null } });
    throw ApiError.unauthorized('Refresh token is no longer valid');
  }

  return issueTokenPair(user);
}

export async function logout(userId) {
  await User.updateOne({ _id: userId }, { $set: { refreshTokenHash: null } });
}
