import { describe, it, expect } from '@jest/globals';
import * as permissions from '../../src/utils/ticketPermissions.js';

const requester = { id: 'requester-1', role: 'Requester' };
const otherRequester = { id: 'requester-2', role: 'Requester' };
const agent = { id: 'agent-1', role: 'Agent' };
const otherAgent = { id: 'agent-2', role: 'Agent' };
const admin = { id: 'admin-1', role: 'Admin' };

const ownTicket = { createdBy: requester.id, assignedTo: agent.id };
const foreignTicket = { createdBy: otherRequester.id, assignedTo: otherAgent.id };
const unassignedOwnTicket = { createdBy: requester.id, assignedTo: null };

describe('ticketPermissions - full permission matrix (CLAUDE.md section 3)', () => {
  describe('Create ticket', () => {
    it.each([
      [requester, true],
      [agent, false],
      [admin, true],
    ])('%o canCreateTicket => %s', (user, expected) => {
      expect(permissions.canCreateTicket(user)).toBe(expected);
    });
  });

  describe('View all tickets', () => {
    it.each([
      [requester, false],
      [agent, true],
      [admin, true],
    ])('%o canViewAllTickets => %s', (user, expected) => {
      expect(permissions.canViewAllTickets(user)).toBe(expected);
    });
  });

  describe('View a specific ticket', () => {
    it('Requester can view their own ticket', () => {
      expect(permissions.canViewTicket(requester, ownTicket)).toBe(true);
    });
    it('Requester cannot view another requester\'s ticket', () => {
      expect(permissions.canViewTicket(requester, foreignTicket)).toBe(false);
    });
    it('Agent can view any ticket', () => {
      expect(permissions.canViewTicket(agent, foreignTicket)).toBe(true);
    });
    it('Admin can view any ticket', () => {
      expect(permissions.canViewTicket(admin, foreignTicket)).toBe(true);
    });
  });

  describe('Assign ticket', () => {
    it('Requester can never assign', () => {
      expect(permissions.canAssignTicket(requester, ownTicket, agent.id)).toBe(false);
    });
    it('Agent may assign to self', () => {
      expect(permissions.canAssignTicket(agent, unassignedOwnTicket, agent.id)).toBe(true);
    });
    it('Agent may not assign to another agent', () => {
      expect(permissions.canAssignTicket(agent, unassignedOwnTicket, otherAgent.id)).toBe(false);
    });
    it('Admin may assign to any agent', () => {
      expect(permissions.canAssignTicket(admin, unassignedOwnTicket, otherAgent.id)).toBe(true);
    });
  });

  describe('Change status', () => {
    it('Requester can never change status', () => {
      expect(permissions.canChangeStatus(requester, ownTicket)).toBe(false);
    });
    it('Assigned agent can change status', () => {
      expect(permissions.canChangeStatus(agent, ownTicket)).toBe(true);
    });
    it('Non-assigned agent cannot change status', () => {
      expect(permissions.canChangeStatus(otherAgent, ownTicket)).toBe(false);
    });
    it('Admin can always change status', () => {
      expect(permissions.canChangeStatus(admin, ownTicket)).toBe(true);
    });

    it('owning Requester may reopen their own Closed ticket (workflow carve-out)', () => {
      const closedOwnTicket = { ...ownTicket, status: 'Closed' };
      expect(permissions.canChangeStatus(requester, closedOwnTicket, 'Reopened')).toBe(true);
    });

    it('non-owning Requester may not reopen someone else\'s Closed ticket', () => {
      const closedForeignTicket = { ...foreignTicket, status: 'Closed' };
      expect(permissions.canChangeStatus(requester, closedForeignTicket, 'Reopened')).toBe(false);
    });

    it('the reopen carve-out does not apply to non-Closed tickets', () => {
      const openOwnTicket = { ...ownTicket, status: 'Open' };
      expect(permissions.canChangeStatus(requester, openOwnTicket, 'Reopened')).toBe(false);
    });
  });

  describe('Delete ticket', () => {
    it.each([
      [requester, false],
      [agent, false],
      [admin, true],
    ])('%o canDeleteTicket => %s', (user, expected) => {
      expect(permissions.canDeleteTicket(user)).toBe(expected);
    });
  });

  describe.each([
    ['comment', permissions.canComment],
    ['uploadAttachment', permissions.canUploadAttachment],
    ['chatOnTicket', permissions.canChatOnTicket],
  ])('%s (owner / assigned-agent / admin shape)', (label, fn) => {
    it('owning Requester is allowed', () => {
      expect(fn(requester, ownTicket)).toBe(true);
    });
    it('non-owning Requester is denied', () => {
      expect(fn(requester, foreignTicket)).toBe(false);
    });
    it('assigned Agent is allowed', () => {
      expect(fn(agent, ownTicket)).toBe(true);
    });
    it('non-assigned Agent is denied', () => {
      expect(fn(otherAgent, ownTicket)).toBe(false);
    });
    it('Admin is always allowed', () => {
      expect(fn(admin, foreignTicket)).toBe(true);
    });
  });
});
