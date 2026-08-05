import { body, param, query } from 'express-validator';
import { STATUSES } from '../utils/ticketStateMachine.js';

// TODO(STUDENT): Build the validation chain for POST /api/tickets.
// It should require:
//   - title: a string, 3-200 characters
//   - description: a string, at least 10 characters
//   - category: a valid Mongo ObjectId
//   - priority: optional, but if present must be one of Low/Medium/High
// Pattern to follow: assignTicketValidator and changeStatusValidator below
// show the exact express-validator shape used everywhere else in this
// file - body('field').isX().withMessage('...'), chained, one array entry
// per field. listTicketsValidator also shows `.optional()` for a field
// that isn't required.
// Why this matters: right now this array is empty, so nothing is checked
// before the request reaches the controller - ticketService.createTicket()
// still guards against an unknown/invalid category (you'll get a clean
// error either way), but a malformed category id that isn't even a valid
// ObjectId shape will crash through as an unhandled 500 instead of a clean
// 400, and a 2-character title or 1-word description will be silently
// accepted.
// Test it: POST /api/tickets with a 2-character title should 400 once
// implemented. Right now it succeeds (201).
export const createTicketValidator = [];

export const listTicketsValidator = [
  query('status').optional().isIn(STATUSES).withMessage('Invalid status filter'),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('sort').optional().isString(),
  query('search').optional().isString().trim(),
];

export const ticketIdParamValidator = [param('id').isMongoId().withMessage('Invalid ticket id')];

export const changeStatusValidator = [
  param('id').isMongoId().withMessage('Invalid ticket id'),
  body('status').isIn(STATUSES).withMessage('Invalid status value'),
];

export const assignTicketValidator = [
  param('id').isMongoId().withMessage('Invalid ticket id'),
  body('agentId').isMongoId().withMessage('A valid agentId is required'),
];
