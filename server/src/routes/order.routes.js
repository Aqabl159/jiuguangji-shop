import { Router } from 'express';
import { create, list, detail, pay, cancel, confirm } from '../controllers/order.controller.js';
import { auth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

// 订单路由：全部需要登录
const router = Router();

router.use(auth);

router.post('/', asyncHandler(create));
router.get('/', asyncHandler(list));
router.get('/:id', asyncHandler(detail));
router.post('/:id/pay', asyncHandler(pay));
router.post('/:id/cancel', asyncHandler(cancel));
router.post('/:id/confirm', asyncHandler(confirm));

export default router;
