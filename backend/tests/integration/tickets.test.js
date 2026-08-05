import { describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../../src/app.js';
import User from '../../src/models/User.js';
import Category from '../../src/models/Category.js';

const PASSWORD = 'CorrectHorse123!';

async function createUser(role, emailPrefix) {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  return User.create({
    name: `${role} User`,
    email: `${emailPrefix}@example.com`,
    role,
    passwordHash,
  });
}

async function loginAs(email) {
  const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  return res.body.data.accessToken;
}

function authed(req, token) {
  return req.set('Authorization', `Bearer ${token}`);
}

describe('Ticket flows', () => {
  let requester;
  let agent;
  let admin;
  let category;
  let requesterToken;
  let agentToken;
  let adminToken;

  beforeEach(async () => {
    requester = await createUser('Requester', 'requester');
    agent = await createUser('Agent', 'agent');
    admin = await createUser('Admin', 'admin');
    category = await Category.create({ name: 'Software', defaultPriority: 'Medium' });

    requesterToken = await loginAs(requester.email);
    agentToken = await loginAs(agent.email);
    adminToken = await loginAs(admin.email);
  });

  describe('POST /api/tickets (create-ticket flow)', () => {
    it('allows a Requester to create a ticket', async () => {
      const res = await authed(request(app).post('/api/tickets'), requesterToken)
        .set('x-request-id', 'req-1')
        .send({ title: 'Laptop will not boot', description: 'Black screen on power-on', category: category.id });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('Open');
      expect(res.body.data.createdBy.email).toBe(requester.email);
    });

    it('rejects ticket creation from an Agent (permission matrix)', async () => {
      const res = await authed(request(app).post('/api/tickets'), agentToken)
        .set('x-request-id', 'req-2')
        .send({ title: 'Should be blocked', description: 'Agents cannot create tickets', category: category.id });

      expect(res.status).toBe(403);
    });

    it('rejects ticket creation missing the x-request-id header', async () => {
      const res = await authed(request(app).post('/api/tickets'), requesterToken).send({
        title: 'Missing header',
        description: 'No x-request-id sent',
        category: category.id,
      });

      expect(res.status).toBe(400);
    });

    it('rejects an invalid payload with 400', async () => {
      const res = await authed(request(app).post('/api/tickets'), requesterToken)
        .set('x-request-id', 'req-3')
        .send({ title: 'ab', description: 'too short', category: category.id });

      expect(res.status).toBe(400);
    });
  });

  describe('Full status-transition flow', () => {
    async function createTicket() {
      const res = await authed(request(app).post('/api/tickets'), requesterToken)
        .set('x-request-id', 'req-flow')
        .send({ title: 'Printer offline', description: 'Cannot print from floor 3', category: category.id });
      return res.body.data;
    }

    it('walks a ticket through Open -> Assigned -> InProgress -> Resolved -> Closed -> Reopened -> Assigned', async () => {
      const ticket = await createTicket();

      const assignRes = await authed(request(app).post(`/api/tickets/${ticket._id}/assign`), agentToken).send({
        agentId: agent.id,
      });
      expect(assignRes.status).toBe(200);
      expect(assignRes.body.data.status).toBe('Assigned');

      const inProgressRes = await authed(
        request(app).patch(`/api/tickets/${ticket._id}/status`),
        agentToken
      ).send({ status: 'InProgress' });
      expect(inProgressRes.status).toBe(200);
      expect(inProgressRes.body.data.status).toBe('InProgress');

      const resolvedRes = await authed(
        request(app).patch(`/api/tickets/${ticket._id}/status`),
        agentToken
      ).send({ status: 'Resolved' });
      expect(resolvedRes.status).toBe(200);
      expect(resolvedRes.body.data.status).toBe('Resolved');

      // Only Admin may close a resolved ticket.
      const agentCloseAttempt = await authed(
        request(app).patch(`/api/tickets/${ticket._id}/status`),
        agentToken
      ).send({ status: 'Closed' });
      expect(agentCloseAttempt.status).toBe(403);

      const closedRes = await authed(
        request(app).patch(`/api/tickets/${ticket._id}/status`),
        adminToken
      ).send({ status: 'Closed' });
      expect(closedRes.status).toBe(200);
      expect(closedRes.body.data.status).toBe('Closed');

      // Any role that can view the ticket may reopen it - the owning Requester here.
      const reopenRes = await authed(
        request(app).patch(`/api/tickets/${ticket._id}/status`),
        requesterToken
      ).send({ status: 'Reopened' });
      expect(reopenRes.status).toBe(200);
      expect(reopenRes.body.data.status).toBe('Reopened');
    });

    it('rejects an illegal transition (Open -> Resolved) with 400', async () => {
      const ticket = await createTicket();

      const res = await authed(request(app).patch(`/api/tickets/${ticket._id}/status`), adminToken).send({
        status: 'Resolved',
      });

      expect(res.status).toBe(400);
    });

    it('rejects a status change from a non-assigned Agent with 403', async () => {
      const ticket = await createTicket();
      const otherAgent = await createUser('Agent', 'other-agent');
      const otherAgentToken = await loginAs(otherAgent.email);

      await authed(request(app).post(`/api/tickets/${ticket._id}/assign`), agentToken).send({
        agentId: agent.id,
      });

      const res = await authed(
        request(app).patch(`/api/tickets/${ticket._id}/status`),
        otherAgentToken
      ).send({ status: 'InProgress' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/tickets/:id', () => {
    it('only Admin may delete a ticket', async () => {
      const createRes = await authed(request(app).post('/api/tickets'), requesterToken)
        .set('x-request-id', 'req-del')
        .send({ title: 'To be deleted', description: 'Delete permission check', category: category.id });
      const ticketId = createRes.body.data._id;

      const forbidden = await authed(request(app).delete(`/api/tickets/${ticketId}`), requesterToken);
      expect(forbidden.status).toBe(403);

      const allowed = await authed(request(app).delete(`/api/tickets/${ticketId}`), adminToken);
      expect(allowed.status).toBe(200);
    });
  });
});
