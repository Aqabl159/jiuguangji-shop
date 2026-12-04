import { Router } from 'express';
import { list, add, updateQuantity, remove } from '../controllers/cart.controller.js';
import { auth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

// 购物车路由：全部需要登录
const router = Router();

router.use(auth);

router.get('/', asyncHandler(list));
router.post('/', asyncHandler(add));
router.put('/:productId', asyncHandler(updateQuantity));
router.delete('/:productId', asyncHandler(remove));

export default router;
