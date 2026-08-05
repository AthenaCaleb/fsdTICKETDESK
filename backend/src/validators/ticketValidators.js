import { body, param, query } from 'express-validator';
import { STATUSES } from '../utils/ticketStateMachine.js';

export const createTicketValidator = [
  body('title').isString().trim().isLength({ min: 3, max: 200 }).withMessage('Title must be 3-200 characters'),
  body('description').isString().trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('category').isMongoId().withMessage('A valid category id is required'),
  body('priority').optional().isIn(['Low', 'Medium', 'High']).withMessage('Invalid priority'),
];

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
