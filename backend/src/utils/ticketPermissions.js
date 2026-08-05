/**
 * Pure permission-matrix logic (see CLAUDE.md section 3), kept separate
 * from Express so it is trivially unit-testable in isolation and reusable
 * from both HTTP middleware (middlewares/permit.js) and the Socket.io
 * handshake/room-join checks (sockets/chatSocket.js), which need the exact
 * same rules but have no `req`/`res` to hang a middleware off of.
 *
 * | Action             | Requester         | Agent                | Admin |
 * |--------------------|-------------------|----------------------|-------|
 * | Create ticket      | yes               | no                   | yes   |
 * | View own tickets   | yes               | -                    | yes   |
 * | View all tickets   | no                | yes                  | yes   |
 * | Assign ticket      | no                | yes (self only)      | yes (any) |
 * | Change status      | no                | yes (if assigned)    | yes   |
 * | Delete ticket      | no                | no                   | yes   |
 * | Comment            | yes (own tickets) | yes (assigned)       | yes   |
 * | Upload attachment  | yes (own tickets) | yes (assigned)       | yes   |
 * | Chat on ticket     | yes (own tickets) | yes (assigned)       | yes   |
 */

export function isOwner(user, ticket) {
  return ticket.createdBy.toString() === user.id;
}

export function isAssignedAgent(user, ticket) {
  return ticket.assignedTo && ticket.assignedTo.toString() === user.id;
}

export function canCreateTicket(user) {
  return user.role === 'Requester' || user.role === 'Admin';
}

export function canViewAllTickets(user) {
  return user.role === 'Agent' || user.role === 'Admin';
}

/** Governs both reading a single ticket and listing "my tickets". */
export function canViewTicket(user, ticket) {
  if (user.role === 'Admin') return true;
  if (user.role === 'Agent') return true; // agents can view all tickets
  if (user.role === 'Requester') return isOwner(user, ticket);
  return false;
}

/**
 * `targetAgentId` is the agent the ticket is being assigned to (from the
 * request body). Agents may only assign to themselves; Admins may assign
 * to anyone.
 */
export function canAssignTicket(user, ticket, targetAgentId) {
  if (user.role === 'Admin') return true;
  if (user.role === 'Agent') return targetAgentId === user.id;
  return false;
}

/**
 * `targetStatus` is optional context for the one carve-out in the workflow
 * (see utils/ticketStateMachine.js): reopening a Closed ticket is allowed
 * for *any* role that can view it (so a Requester can reopen their own
 * closed ticket), not just the general "Admin or assigned Agent" rule that
 * governs every other status change.
 */
export function canChangeStatus(user, ticket, targetStatus) {
  if (user.role === 'Admin') return true;

  // TODO(STUDENT): Implement the Agent branch of this permission check.
  // Per the matrix above: an Agent may change status only on a ticket
  // that is assigned to them.
  // Pattern to follow: the Admin branch immediately above returns `true`
  // unconditionally; `canAssignTicket()` a few lines up in this same file
  // shows the shape for an Agent-only check (`user.role === 'Agent'`), and
  // `isAssignedAgent(user, ticket)` (defined near the top of this file) is
  // the exact helper you need here - don't reimplement it.
  // Test it: log in as the Agent assigned to a ticket and PATCH its status
  // - should succeed. Log in as a *different* Agent and try the same PATCH
  // on the same ticket - should 403.

  if (targetStatus === 'Reopened' && ticket.status === 'Closed') {
    return canViewTicket(user, ticket);
  }

  return false;
}

export function canDeleteTicket(user) {
  return user.role === 'Admin';
}

export function canComment(user, ticket) {
  if (user.role === 'Admin') return true;
  if (user.role === 'Agent') return isAssignedAgent(user, ticket);

  // TODO(STUDENT): Implement the Requester branch of this permission check.
  // Per the matrix above: a Requester may comment only on a ticket they
  // themselves created (own tickets).
  // Pattern to follow: the Agent branch immediately above this comment
  // checks `user.role === 'Agent'` and delegates to a helper
  // (`isAssignedAgent`) - do the same shape here, but with `isOwner(user,
  // ticket)` (defined near the top of this file) instead.
  // Test it: as the Requester who created a ticket, POST a comment on it -
  // should succeed (201). As a *different* Requester, try the same POST on
  // someone else's ticket - should 403. Note this one function also gates
  // canUploadAttachment() and canChatOnTicket() below (they both delegate
  // here) - fixing this one function fixes all three features at once.

  return false;
}

export function canUploadAttachment(user, ticket) {
  // Same shape as commenting: owner (Requester), assigned agent, or Admin.
  return canComment(user, ticket);
}

export function canChatOnTicket(user, ticket) {
  // Same shape as commenting/attachments.
  return canComment(user, ticket);
}
