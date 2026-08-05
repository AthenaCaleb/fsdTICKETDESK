import express from 'express';
import * as ticketController from '../controllers/ticketController.js';
import * as commentController from '../controllers/commentController.js';
import * as attachmentController from '../controllers/attachmentController.js';
import * as chatController from '../controllers/chatController.js';
import * as activityLogController from '../controllers/activityLogController.js';

import authenticate from '../middlewares/auth.js';
import loadTicket from '../middlewares/loadTicket.js';
import permit from '../middlewares/permit.js';
import validate from '../middlewares/validate.js';
import requireRequestId from '../middlewares/requireRequestId.js';
import { upload, handleUploadErrors } from '../middlewares/upload.js';

import {
  createTicketValidator,
  listTicketsValidator,
  ticketIdParamValidator,
  changeStatusValidator,
  assignTicketValidator,
} from '../validators/ticketValidators.js';
import { addCommentValidator } from '../validators/commentValidators.js';
import { attachmentIdParamValidator } from '../validators/attachmentValidators.js';

const router = express.Router();

router.use(authenticate);

/**
 * @openapi
 * /tickets:
 *   get:
 *     summary: List tickets (role-scoped, filterable, paginated)
 *     tags: [Tickets]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [Open, Assigned, InProgress, Resolved, Closed, Reopened] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: sort
 *         schema: { type: string, default: '-createdAt' }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200: { description: Paginated ticket list }
 *   post:
 *     summary: Create a ticket (Requester or Admin)
 *     tags: [Tickets]
 *     parameters:
 *       - in: header
 *         name: x-request-id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, description, category]
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               category: { type: string }
 *               priority: { type: string, enum: [Low, Medium, High] }
 *     responses:
 *       201: { description: Ticket created }
 *       403: { description: Requesters/Admins only }
 */
// Listing is role-scoped inside ticketService itself (Requesters only ever
// get their own tickets back), so no extra permit() gate is needed here -
// "view all tickets" vs "view own tickets" is a query-shape decision, not
// an allow/deny one.
// TODO(STUDENT): Once you've built middlewares/rateLimiter.js's
// ticketCreateRateLimiter, import it at the top of this file and add it
// to the .post(...) chain below (first, before requireRequestId - rate
// limiting should reject an over-quota client before spending any work
// validating their request).
// Pattern to follow: see middlewares/rateLimiter.js itself for the full
// build - this is just the "wire it into the route" half of that same
// item.
// Test it: script 25+ rapid POST /api/tickets requests from one IP -
// once wired in here (and built out in rateLimiter.js), excess requests
// should 429.
router
  .route('/')
  .get(listTicketsValidator, validate, ticketController.listTickets)
  .post(requireRequestId, createTicketValidator, validate, permit('createTicket'), ticketController.createTicket);

/**
 * @openapi
 * /tickets/{id}:
 *   get:
 *     summary: Get a single ticket by id
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Ticket found }
 *       404: { description: Ticket not found }
 *   delete:
 *     summary: Delete a ticket (Admin only)
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Ticket deleted }
 *       403: { description: Admins only }
 */
router
  .route('/:id')
  .get(ticketIdParamValidator, validate, loadTicket, permit('viewTicket'), ticketController.getTicket)
  .delete(ticketIdParamValidator, validate, loadTicket, permit('deleteTicket'), ticketController.deleteTicket);

/**
 * @openapi
 * /tickets/{id}/status:
 *   patch:
 *     summary: Transition a ticket's status through the enforced workflow
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [Open, Assigned, InProgress, Resolved, Closed, Reopened] }
 *     responses:
 *       200: { description: Status updated }
 *       400: { description: Illegal transition }
 *       403: { description: Not permitted for this role/assignment }
 */
router.patch(
  '/:id/status',
  changeStatusValidator,
  validate,
  loadTicket,
  permit('changeStatus'),
  ticketController.changeStatus
);

/**
 * @openapi
 * /tickets/{id}/assign:
 *   post:
 *     summary: Assign a ticket to an agent
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [agentId]
 *             properties:
 *               agentId: { type: string }
 *     responses:
 *       200: { description: Ticket assigned }
 *       403: { description: Agents may only self-assign; Admins may assign to anyone }
 */
router.post(
  '/:id/assign',
  assignTicketValidator,
  validate,
  loadTicket,
  permit('assignTicket'),
  ticketController.assignTicket
);

/**
 * @openapi
 * /tickets/{id}/comments:
 *   get:
 *     summary: List comments on a ticket
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Comment list }
 *   post:
 *     summary: Add a comment to a ticket
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [message]
 *             properties:
 *               message: { type: string }
 *     responses:
 *       201: { description: Comment added }
 */
// TODO(STUDENT): Require a custom header on this endpoint too, the same
// way POST /tickets already requires `x-request-id` (see
// middlewares/requireRequestId.js and its use a little further up in
// this same file, on the `.route('/')` .post(...) chain).
// Build: either reuse requireRequestId as-is (add it to the .post(...)
// chain below, first, before addCommentValidator), or write a new
// middleware requiring a different header if you'd rather practice
// building one from scratch. Then mirror how ticketService.createTicket()
// threads requestId through into its ActivityLog entry's metadata (see
// services/ticketService.js) - do the same in services/commentService.js's
// addComment(), so the header actually ends up recorded somewhere, not
// just checked and discarded.
// Pattern to follow: middlewares/requireRequestId.js (a ~15-line file) is
// the exact middleware to reuse or mirror, and its use a few lines up in
// this same file on the '/' .post(...) chain shows how it's wired into a
// route.
// Test it: POST /api/tickets/:id/comments without an x-request-id header
// should 400 once wired in. Right now it succeeds without one.
router
  .route('/:id/comments')
  .get(ticketIdParamValidator, validate, loadTicket, permit('viewTicket'), commentController.listComments)
  .post(addCommentValidator, validate, loadTicket, permit('comment'), commentController.addComment);

/**
 * @openapi
 * /tickets/{id}/attachments:
 *   post:
 *     summary: Upload an attachment to a ticket (image or PDF, max 5MB)
 *     tags: [Attachments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       201: { description: Attachment uploaded }
 *       400: { description: Invalid file type or too large }
 */
router.post(
  '/:id/attachments',
  ticketIdParamValidator,
  validate,
  loadTicket,
  permit('uploadAttachment'),
  upload.single('file'),
  handleUploadErrors,
  attachmentController.uploadAttachment
);

/**
 * @openapi
 * /tickets/{id}/attachments/{fileId}:
 *   get:
 *     summary: Download/stream an attachment
 *     tags: [Attachments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: fileId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: File stream }
 *       404: { description: Attachment not found }
 */
router.get(
  '/:id/attachments/:fileId',
  attachmentIdParamValidator,
  validate,
  loadTicket,
  permit('viewTicket'),
  attachmentController.downloadAttachment
);

/**
 * @openapi
 * /tickets/{id}/chat:
 *   get:
 *     summary: Fetch persisted chat history for a ticket
 *     description: >
 *       Socket.io only pushes messages in real time to currently-connected
 *       clients; this endpoint reads the same ChatMessage collection so
 *       history survives a page refresh or a client that connects late.
 *     tags: [Chat]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Chat message history }
 */
router.get(
  '/:id/chat',
  ticketIdParamValidator,
  validate,
  loadTicket,
  permit('chat'),
  chatController.listChatMessages
);

/**
 * @openapi
 * /tickets/{id}/activity:
 *   get:
 *     summary: Business-level audit trail for a ticket (status changes, assignment, comments, attachments)
 *     description: >
 *       Distinct from the Winston/Morgan operational logs - this is the
 *       user-facing "what happened to this ticket" history shown in the
 *       ticket detail activity panel.
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Activity log entries }
 */
router.get(
  '/:id/activity',
  ticketIdParamValidator,
  validate,
  loadTicket,
  permit('viewTicket'),
  activityLogController.listActivity
);

export default router;
