import { verifyAccessToken } from '../utils/jwt.js';
import ApiError from '../utils/ApiError.js';
import User from '../models/User.js';
import asyncHandler from './asyncHandler.js';

/**
 * Verifies the Bearer access token JWT on every protected route and attaches
 * a minimal `req.user` ({ id, role, name, email }). We re-verify against the
 * DB (not just trust the token payload) so a deleted/deactivated user is
 * rejected immediately rather than continuing to work until token expiry.
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw ApiError.unauthorized('Missing or malformed Authorization header');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  if (payload.type !== 'access') {
    throw ApiError.unauthorized('Token is not an access token');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw ApiError.unauthorized('User account no longer exists');
  }

  req.user = { id: user._id.toString(), role: user.role, name: user.name, email: user.email };
  next();
});

export default authenticate;
