import { Router } from 'express';
import { list, detail } from '../controllers/product.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

router.get('/', asyncHandler(list));
router.get('/:id', asyncHandler(detail));

export default router;
