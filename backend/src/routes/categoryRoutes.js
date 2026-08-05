import express from 'express';
import * as categoryController from '../controllers/categoryController.js';
import authenticate from '../middlewares/auth.js';

const router = express.Router();

/**
 * @openapi
 * /categories:
 *   get:
 *     summary: List ticket categories (read-only reference data)
 *     tags: [Categories]
 *     responses:
 *       200: { description: Category list }
 */
router.get('/', authenticate, categoryController.listCategories);

export default router;
