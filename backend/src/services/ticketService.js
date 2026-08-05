import Ticket from '../models/Ticket.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import * as stateMachine from '../utils/ticketStateMachine.js';
import * as queryBuilder from '../utils/ticketQueryBuilder.js';
import * as activityLogService from './activityLogService.js';
import * as notificationService from './notificationService.js';

export async function createTicket(user, payload, requestId) {
  const category = await Category.findById(payload.category);
  if (!category) {
    throw ApiError.badRequest('Unknown category');
  }

  const ticket = await Ticket.create({
    title: payload.title,
    description: payload.description,
    category: category._id,
    priority: payload.priority || category.defaultPriority,
    createdBy: user.id,
    status: 'Open',
  });

  await activityLogService.record(ticket._id, 'ticket_created', user.id, {
    title: ticket.title,
    requestId,
  });

  return ticket.populate([
    { path: 'category', select: 'name defaultPriority' },
    { path: 'createdBy', select: 'name email role' },
  ]);
}

/**
 * Lists tickets scoped by role: Requesters only ever see their own tickets
 * (enforced here, not just at the route level, so a crafted query string
 * can't widen the result set); Agents/Admins can see everything and filter.
 *
 * Filtering, sorting, and pagination are delegated to
 * utils/ticketQueryBuilder.js - see that file for the three pieces still
 * left as TODOs (items 14-16).
 */
export async function listTickets(user, { status, page, limit, sort, search } = {}) {
  let query = queryBuilder.buildBaseFilter(user, { status });
  query = queryBuilder.applySearchFilter(query, search);

  const resolvedSort = queryBuilder.resolveSort(sort);
  const { page: resolvedPage, limit: resolvedLimit, skip } = queryBuilder.resolvePagination({ page, limit });

  const [items, total] = await Promise.all([
    Ticket.find(query)
      .sort(resolvedSort)
      .skip(skip)
      .limit(resolvedLimit)
      .populate('category', 'name defaultPriority')
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role'),
    Ticket.countDocuments(query),
  ]);

  return {
    items,
    pagination: { page: resolvedPage, limit: resolvedLimit, total, pages: Math.ceil(total / resolvedLimit) },
  };
}

export async function getTicketById(ticketId) {
  const ticket = await Ticket.findById(ticketId)
    .populate('category', 'name defaultPriority')
    .populate('createdBy', 'name email role')
    .populate('assignedTo', 'name email role')
    .populate('attachments.uploadedBy', 'name email role');

  if (!ticket) {
    throw ApiError.notFound('Ticket not found');
  }
  return ticket;
}

export async function assignTicket(user, ticket, agentId) {
  const agent = await User.findById(agentId);
  if (!agent || agent.role !== 'Agent') {
    throw ApiError.badRequest('agentId must reference an existing Agent');
  }

  ticket.assignedTo = agent._id;
  if (ticket.status === 'Open' || ticket.status === 'Reopened') {
    stateMachine.assertTransition(ticket.status, 'Assigned', user.role);
    ticket.status = 'Assigned';
  }
  await ticket.save();

  await activityLogService.record(ticket._id, 'assigned', user.id, { agentId: agent._id });

  await notificationService.notify(
    agent._id,
    'ticket_assigned',
    ticket._id,
    `You have been assigned to ticket "${ticket.title}"`
  );

  return ticket;
}

export async function changeStatus(user, ticket, newStatus) {
  stateMachine.assertTransition(ticket.status, newStatus, user.role);

  const previousStatus = ticket.status;
  ticket.status = newStatus;
  await ticket.save();

  await activityLogService.record(ticket._id, 'status_changed', user.id, {
    from: previousStatus,
    to: newStatus,
  });

  const notifyTargets = new Set();
  if (ticket.createdBy) notifyTargets.add(ticket.createdBy.toString());
  if (ticket.assignedTo) notifyTargets.add(ticket.assignedTo.toString());
  notifyTargets.delete(user.id);

  await Promise.all(
    [...notifyTargets].map((recipientId) =>
      notificationService.notify(
        recipientId,
        'status_changed',
        ticket._id,
        `Ticket "${ticket.title}" moved from ${previousStatus} to ${newStatus}`
      )
    )
  );

  return ticket;
}

export async function deleteTicket(ticketId) {
  const result = await Ticket.findByIdAndDelete(ticketId);
  if (!result) {
    throw ApiError.notFound('Ticket not found');
  }
  return result;
}
