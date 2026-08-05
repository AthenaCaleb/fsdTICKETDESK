/**
 * Client-side mirror of backend/src/utils/ticketPermissions.js, used only
 * to decide what to show/hide in the UI (e.g. don't render a comment box
 * a Requester isn't allowed to use). This is a UX nicety, never the actual
 * protection - every one of these actions is re-checked server-side
 * regardless of what the frontend renders.
 */

function isOwner(user, ticket) {
  return ticket.createdBy?._id === user.id || ticket.createdBy === user.id;
}

function isAssignedAgent(user, ticket) {
  const assignedId = ticket.assignedTo?._id || ticket.assignedTo;
  return Boolean(assignedId) && assignedId === user.id;
}

export function canInteractWithTicket(user, ticket) {
  if (user.role === 'Admin') return true;
  if (user.role === 'Agent') return isAssignedAgent(user, ticket);
  if (user.role === 'Requester') return isOwner(user, ticket);
  return false;
}

export function canChangeStatus(user, ticket, targetStatus) {
  if (user.role === 'Admin') return true;
  if (user.role === 'Agent') return isAssignedAgent(user, ticket);
  if (targetStatus === 'Reopened' && ticket.status === 'Closed') {
    if (user.role === 'Requester') return isOwner(user, ticket);
    return true;
  }
  return false;
}

export function canAssign(user) {
  return user.role === 'Agent' || user.role === 'Admin';
}

export function canDelete(user) {
  return user.role === 'Admin';
}
