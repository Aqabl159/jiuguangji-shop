import { Router } from 'express';
import {
  list, detail, create, update, updateStatus, remove,
} from '../controllers/admin/product.controller.js';
import { list as listOrders, detail as orderDetail, ship } from '../controllers/admin/order.controller.js';
import { auth, requireAdmin } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { uploadSingle } from '../middleware/upload.js';

// 后台路由：全部挂 auth + requireAdmin（普通用户令牌返回 403）
const router = Router();

router.use(auth, requireAdmin);

router.get('/products', asyncHandler(list));
router.get('/products/:id', asyncHandler(detail));
router.post('/products', asyncHandler(create));
router.put('/products/:id', asyncHandler(update));
router.patch('/products/:id/status', asyncHandler(updateStatus));
router.delete('/products/:id', asyncHandler(remove));

// 阶段 3.3：后台订单管理（列表/详情/发货）
router.get('/orders', asyncHandler(listOrders));
router.get('/orders/:id', asyncHandler(orderDetail));
router.post('/orders/:id/ship', asyncHandler(ship));

// 单图上传：multer 处理文件校验，成功后返回可访问路径
router.post('/upload', (req, res) => {
  uploadSingle(req, res, (err) => {
    if (err) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? '图片不能超过 5MB' : err.message;
      return res.status(400).json({ message });
    }
    if (!req.file) {
      return res.status(400).json({ message: '请选择图片文件' });
    }
    res.json({ url: `/uploads/products/${req.file.filename}` });
  });
});

export default router;
