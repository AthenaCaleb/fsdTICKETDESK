import ApiError from '../utils/ApiError.js';
import * as permissions from '../utils/ticketPermissions.js';

/**
 * Middleware factory enforcing the permission matrix from CLAUDE.md
 * section 3. This is the ONLY place ticket permission decisions are made
 * server-side - the frontend hiding a button is a UX nicety, never the
 * actual protection, so every write/read route that depends on role or
 * ownership goes through here.
 *
 * `action` selects which rule from ticketPermissions to apply. Actions that
 * depend on the ticket itself (ownership/assignment) require loadTicket to
 * have already run so req.ticket is populated.
 */
export default function permit(action) {
  return function permitMiddleware(req, res, next) {
    const { user, ticket } = req;

    switch (action) {
      case 'createTicket':
        if (!permissions.canCreateTicket(user)) {
          return next(ApiError.forbidden('Requesters and Admins may create tickets'));
        }
        break;

      case 'viewAllTickets':
        if (!permissions.canViewAllTickets(user)) {
          return next(ApiError.forbidden('You do not have permission to view all tickets'));
        }
        break;

      case 'viewTicket':
        if (!permissions.canViewTicket(user, ticket)) {
          return next(ApiError.forbidden('You do not have permission to view this ticket'));
        }
        break;

      case 'assignTicket': {
        const targetAgentId = req.body.agentId;
        if (!permissions.canAssignTicket(user, ticket, targetAgentId)) {
          return next(
            ApiError.forbidden('Agents may only assign tickets to themselves; only Admins may assign to others')
          );
        }
        break;
      }

      case 'changeStatus':
        if (!permissions.canChangeStatus(user, ticket, req.body.status)) {
          return next(ApiError.forbidden('You do not have permission to change this ticket\'s status'));
        }
        break;

      case 'deleteTicket':
        if (!permissions.canDeleteTicket(user)) {
          return next(ApiError.forbidden('Only Admins may delete tickets'));
        }
        break;

      case 'comment':
        if (!permissions.canComment(user, ticket)) {
          return next(ApiError.forbidden('You do not have permission to comment on this ticket'));
        }
        break;

      case 'uploadAttachment':
        if (!permissions.canUploadAttachment(user, ticket)) {
          return next(ApiError.forbidden('You do not have permission to upload attachments to this ticket'));
        }
        break;

      case 'chat':
        if (!permissions.canChatOnTicket(user, ticket)) {
          return next(ApiError.forbidden('You do not have permission to chat on this ticket'));
        }
        break;

      default:
        return next(new Error(`Unknown permission action: ${action}`));
    }

    next();
  };
}
