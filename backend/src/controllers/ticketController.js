import asyncHandler from '../middlewares/asyncHandler.js';
import * as ticketService from '../services/ticketService.js';
import { success } from '../utils/response.js';

export const createTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.createTicket(req.user, req.body, req.requestId);
  return success(res, ticket, 'Ticket created', 201);
});

export const listTickets = asyncHandler(async (req, res) => {
  const result = await ticketService.listTickets(req.user, req.query);
  return success(res, result, 'Tickets fetched');
});

export const getTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.getTicketById(req.params.id);
  return success(res, ticket, 'Ticket fetched');
});

export const assignTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.assignTicket(req.user, req.ticket, req.body.agentId);
  return success(res, ticket, 'Ticket assigned');
});

export const changeStatus = asyncHandler(async (req, res) => {
  const ticket = await ticketService.changeStatus(req.user, req.ticket, req.body.status);
  return success(res, ticket, 'Ticket status updated');
});

export const deleteTicket = asyncHandler(async (req, res) => {
  await ticketService.deleteTicket(req.params.id);
  return success(res, null, 'Ticket deleted');
});
