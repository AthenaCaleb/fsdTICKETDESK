import asyncHandler from '../middlewares/asyncHandler.js';
import * as categoryService from '../services/categoryService.js';
import { success } from '../utils/response.js';

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.listCategories();
  return success(res, categories, 'Categories fetched');
});
