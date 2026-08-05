import asyncHandler from '../middlewares/asyncHandler.js';
import * as chatService from '../services/chatService.js';
import { success } from '../utils/response.js';

export const listChatMessages = asyncHandler(async (req, res) => {
  const messages = await chatService.listMessages(req.params.id);
  return success(res, messages, 'Chat history fetched');
});
