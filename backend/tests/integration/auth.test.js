import { describe, it, expect } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../../src/app.js';
import User from '../../src/models/User.js';

const PASSWORD = 'CorrectHorse123!';

async function createUser(overrides = {}) {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  return User.create({
    name: 'Test Requester',
    email: 'requester@example.com',
    role: 'Requester',
    passwordHash,
    ...overrides,
  });
}

describe('Auth flow', () => {
  describe('POST /api/auth/login', () => {
    it('logs in with correct credentials and returns access + refresh tokens', async () => {
      await createUser();

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'requester@example.com', password: PASSWORD });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toEqual(expect.any(String));
      expect(res.body.data.refreshToken).toEqual(expect.any(String));
      expect(res.body.data.user).toMatchObject({ email: 'requester@example.com', role: 'Requester' });
    });

    it('rejects an unknown email with 401', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: PASSWORD });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects a wrong password with 401', async () => {
      await createUser();

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'requester@example.com', password: 'WrongPassword!' });

      expect(res.status).toBe(401);
    });

    it('returns 400 for a malformed request body', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email' });
      expect(res.status).toBe(400);
    });

    it('locks the account after 5 consecutive failed attempts', async () => {
      await createUser();

      for (let i = 0; i < 5; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        const attempt = await request(app)
          .post('/api/auth/login')
          .send({ email: 'requester@example.com', password: 'WrongPassword!' });
        expect(attempt.status).toBe(401);
      }

      const lockedAttempt = await request(app)
        .post('/api/auth/login')
        .send({ email: 'requester@example.com', password: PASSWORD });

      expect(lockedAttempt.status).toBe(423);

      const user = await User.findOne({ email: 'requester@example.com' }).select('+lockUntil');
      expect(user.lockUntil).not.toBeNull();
      expect(user.lockUntil.getTime()).toBeGreaterThan(Date.now());
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('exchanges a valid refresh token for a new token pair and rotates it', async () => {
      await createUser();
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'requester@example.com', password: PASSWORD });

      const { refreshToken } = loginRes.body.data;

      const refreshRes = await request(app).post('/api/auth/refresh').send({ refreshToken });

      expect(refreshRes.status).toBe(200);
      expect(refreshRes.body.data.accessToken).toEqual(expect.any(String));
      expect(refreshRes.body.data.refreshToken).toEqual(expect.any(String));
      expect(refreshRes.body.data.refreshToken).not.toBe(refreshToken);

      // The old refresh token was rotated out and must no longer work.
      const reuseRes = await request(app).post('/api/auth/refresh').send({ refreshToken });
      expect(reuseRes.status).toBe(401);
    });

    it('rejects a garbage refresh token with 401', async () => {
      const res = await request(app).post('/api/auth/refresh').send({ refreshToken: 'not-a-real-token' });
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('revokes the refresh token so it can no longer be used', async () => {
      await createUser();
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'requester@example.com', password: PASSWORD });

      const { accessToken, refreshToken } = loginRes.body.data;

      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`);
      expect(logoutRes.status).toBe(200);

      const refreshAfterLogout = await request(app).post('/api/auth/refresh').send({ refreshToken });
      expect(refreshAfterLogout.status).toBe(401);
    });
  });
});
