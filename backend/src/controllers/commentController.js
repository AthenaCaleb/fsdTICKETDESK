import asyncHandler from '../middlewares/asyncHandler.js';
import * as commentService from '../services/commentService.js';
import { success } from '../utils/response.js';

export const addComment = asyncHandler(async (req, res) => {
  const comment = await commentService.addComment(req.user, req.ticket, req.body.message, req.requestId);
  return success(res, comment, 'Comment added', 201);
});

export const listComments = asyncHandler(async (req, res) => {
  const comments = await commentService.listComments(req.params.id);
  return success(res, comments, 'Comments fetched');
});
