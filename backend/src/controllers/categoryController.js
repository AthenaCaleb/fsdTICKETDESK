import asyncHandler from '../middlewares/asyncHandler.js';
import * as categoryService from '../services/categoryService.js';
import { success } from '../utils/response.js';

// TODO(STUDENT): Retrofit this controller onto the shared response/error
// format used by every other controller in the app.
// Pattern to follow: controllers/userController.js in this same folder -
// wrap the handler in asyncHandler(...) (from ../middlewares/asyncHandler.js)
// instead of a manual try/catch, and call success(res, data, message) (from
// ../utils/response.js) instead of a raw res.json(...).
// Why this matters: the try/catch below swallows any error from
// categoryService.listCategories() - it logs to the console but never
// calls next(err), so on failure the request just hangs forever instead of
// getting a clean error response. asyncHandler exists specifically to
// prevent this.
// Test it: GET /api/categories should keep working normally. To see the
// bug this leaves behind, temporarily make categoryService.listCategories()
// throw - the request will hang with no response instead of returning a
// clean 500, until you retrofit this to asyncHandler.
export const listCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.listCategories();
  return success(res, categories, 'Categories fetched');
});
