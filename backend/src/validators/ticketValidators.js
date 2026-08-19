import { body, param, query } from 'express-validator';
import { STATUSES } from '../utils/ticketStateMachine.js';

export const createTicketValidator = [
  body('title')
    .isString()
    .withMessage('Title must be a string')
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters'),
  body('description')
    .isString()
    .withMessage('Description must be a string')
    .isLength({ min: 10 })
    .withMessage('Description must be at least 10 characters'),
  body('category')
    .isMongoId()
    .withMessage('Category must be a valid Mongo ObjectId'),
  body('priority')
    .optional()
    .isIn(['Low', 'Medium', 'High'])
    .withMessage('Priority must be one of Low, Medium, High'),
];

export const listTicketsValidator = [
  query('status').optional({ checkFalsy: true }).isIn(STATUSES).withMessage('Invalid status filter'),
  query('page')
  .optional()
  .isInt({ min: 1 })
  .withMessage('Page must be a positive integer')
  .toInt(),

query('limit')
  .optional()
  .isInt({ min: 1, max: 100 })
  .withMessage('Limit must be between 1 and 100')
  .toInt(),
  query('sort').optional({ checkFalsy: true }).isString(),
  query('search').optional({ checkFalsy: true }).isString().trim(),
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
