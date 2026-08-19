import { describe, it, expect } from '@jest/globals';
import { assertTransition, STATUSES, TRANSITIONS } from '../../src/utils/ticketStateMachine.js';

describe('ticketStateMachine', () => {
  describe('legal transitions', () => {
    it.each([
      ['Open', 'Assigned', 'Agent'],
      ['Open', 'Assigned', 'Admin'],
      ['Assigned', 'InProgress', 'Agent'],
      ['Assigned', 'InProgress', 'Admin'],
      ['InProgress', 'Resolved', 'Agent'],
      ['InProgress', 'Resolved', 'Admin'],
      ['Resolved', 'Closed', 'Admin'],
      ['Closed', 'Reopened', 'Requester'],
      ['Closed', 'Reopened', 'Agent'],
      ['Closed', 'Reopened', 'Admin'],
      ['Reopened', 'Assigned', 'Agent'],
      ['Reopened', 'Assigned', 'Admin'],
    ])('allows %s -> %s for role %s', (from, to, role) => {
      expect(assertTransition(from, to, role)).toBe(true);
    });
  });

  describe('illegal transitions', () => {
    it.each([
      ['Open', 'InProgress', 'Admin'],
      ['Open', 'Resolved', 'Admin'],
      ['Open', 'Closed', 'Admin'],
      ['Assigned', 'Resolved', 'Admin'],
      ['Assigned', 'Closed', 'Admin'],
      ['InProgress', 'Closed', 'Admin'],
      ['InProgress', 'Open', 'Admin'],
      ['Resolved', 'Open', 'Admin'],
      ['Resolved', 'Reopened', 'Admin'],
      ['Closed', 'Assigned', 'Admin'],
      ['Reopened', 'InProgress', 'Admin'],
      ['Open', 'Reopened', 'Admin'],
    ])('rejects %s -> %s for role %s with a 400 ApiError', (from, to, role) => {
      expect(() => assertTransition(from, to, role)).toThrow(
        expect.objectContaining({ statusCode: 400 })
      );
    });
  });

  describe('role-restricted transitions', () => {
    it('forbids Requester from resolving an in-progress ticket', () => {
      expect(() => assertTransition('InProgress', 'Resolved', 'Requester')).toThrow(
        expect.objectContaining({ statusCode: 403 })
      );
    });

    it('allows Agent to resolve an in-progress ticket', () => {
      expect(assertTransition('InProgress', 'Resolved', 'Agent')).toBe(true);
    });

    it('forbids Agent from closing a resolved ticket', () => {
      expect(() => assertTransition('Resolved', 'Closed', 'Agent')).toThrow(
        expect.objectContaining({ statusCode: 403 })
      );
    });

    it('forbids Requester from closing a resolved ticket', () => {
      expect(() => assertTransition('Resolved', 'Closed', 'Requester')).toThrow(
        expect.objectContaining({ statusCode: 403 })
      );
    });

    it('allows only Admin to close a resolved ticket', () => {
      expect(assertTransition('Resolved', 'Closed', 'Admin')).toBe(true);
    });
  });

  it('rejects unknown statuses with a 400 ApiError', () => {
    expect(() => assertTransition('Open', 'NotAStatus', 'Admin')).toThrow(
      expect.objectContaining({ statusCode: 400 })
    );
    expect(() => assertTransition('NotAStatus', 'Open', 'Admin')).toThrow(
      expect.objectContaining({ statusCode: 400 })
    );
  });

  it('every declared status appears in the STATUSES list', () => {
    const referenced = new Set(Object.keys(TRANSITIONS));
    for (const targets of Object.values(TRANSITIONS)) {
      targets.forEach((t) => referenced.add(t));
    }
    referenced.forEach((status) => expect(STATUSES).toContain(status));
  });
});
