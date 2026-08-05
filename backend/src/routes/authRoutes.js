import express from 'express';
import * as authController from '../controllers/authController.js';
import { loginValidator, refreshTokenValidator } from '../validators/authValidators.js';
import validate from '../middlewares/validate.js';
import { authRateLimiter } from '../middlewares/rateLimiter.js';
import authenticate from '../middlewares/auth.js';

const router = express.Router();

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Authenticate and receive an access + refresh token pair
 *     description: >
 *       Returns a short-lived accessToken (sent as a Bearer token on every
 *       subsequent request) and a long-lived refreshToken (exchanged via
 *       POST /auth/refresh for a new pair once the access token expires).
 *       After 5 consecutive failed attempts for the same account, the
 *       account is locked for a configurable duration (423 response),
 *       independent of the IP-based rate limit on this route.
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *     responses:
 *       200:
 *         description: Login successful, returns accessToken, refreshToken, and user
 *       401:
 *         description: Invalid credentials
 *       423:
 *         description: Account locked due to too many failed attempts
 *       429:
 *         description: Too many attempts from this IP - rate limited
 */
router.post('/login', authRateLimiter, loginValidator, validate, authController.login);

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     summary: Exchange a refresh token for a new access + refresh token pair
 *     description: >
 *       The refresh token is rotated on every use - the presented token is
 *       invalidated and a brand-new one is issued alongside the new access
 *       token, limiting the blast radius of a leaked refresh token.
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200: { description: New accessToken + refreshToken issued }
 *       401: { description: Refresh token invalid, expired, or revoked }
 */
router.post('/refresh', authRateLimiter, refreshTokenValidator, validate, authController.refresh);

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     summary: Revoke the current user's refresh token
 *     tags: [Auth]
 *     responses:
 *       200: { description: Logged out }
 */
router.post('/logout', authenticate, authController.logout);

export default router;
