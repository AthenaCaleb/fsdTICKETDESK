import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import config from '../config/index.js';

/**
 * Access tokens are short-lived and carry the claims the rest of the app
 * reads on every request (role, name, email). Refresh tokens are long-lived,
 * carry only the subject + a random `jti` (so two refresh tokens issued in
 * the same second still hash to different values), and are signed with a
 * *different* secret so a leaked access token alone can never be replayed
 * as a refresh token.
 */
function signAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, name: user.name, email: user.email, type: 'access' },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function signRefreshToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), type: 'refresh', jti: crypto.randomUUID() },
    config.jwtRefreshSecret,
    { expiresIn: config.jwtRefreshExpiresIn }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, config.jwtRefreshSecret);
}

export { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken };
