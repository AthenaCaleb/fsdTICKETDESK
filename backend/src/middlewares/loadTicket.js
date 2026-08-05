import mongoose from 'mongoose';
import Ticket from '../models/Ticket.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from './asyncHandler.js';

/**
 * Loads the ticket named by :id onto req.ticket so downstream permission
 * checks (middlewares/permit.js) and controllers don't each re-fetch it.
 * Centralizing this also guarantees a consistent 404/400 for bad ids
 * instead of every controller reimplementing the same guard.
 */
const loadTicket = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest('Invalid ticket id');
  }

  const ticket = await Ticket.findById(id);
  if (!ticket) {
    throw ApiError.notFound('Ticket not found');
  }

  req.ticket = ticket;
  next();
});

export default loadTicket;
