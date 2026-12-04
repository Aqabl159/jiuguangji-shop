import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { notFound, errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.routes.js';
import categoryRoutes from './routes/category.routes.js';
import conditionGradeRoutes from './routes/conditionGrade.routes.js';
import productRoutes from './routes/product.routes.js';
import adminRoutes from './routes/admin.routes.js';
import cartRoutes from './routes/cart.routes.js';
import orderRoutes from './routes/order.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// 全局中间件：跨域支持与 JSON 请求体解析
app.use(cors());
app.use(express.json());

// 商品图片静态目录（数据库只存路径）
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', name: 'jiuguangji-server' });
});

// 业务路由按阶段逐步挂载（阶段 1：用户认证）
app.use('/api/auth', authRoutes);

// 阶段 2：商品数据链路（分类/字典/商品浏览均为公开接口）
app.use('/api/categories', categoryRoutes);
app.use('/api/condition-grades', conditionGradeRoutes);
app.use('/api/products', productRoutes);

// 后台管理接口（阶段 2.2：商品管理 + 图片上传）
app.use('/api/admin', adminRoutes);

// 阶段 3：交易闭环（购物车与订单，全部需要登录）
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

// 404 与统一错误处理
app.use(notFound);
app.use(errorHandler);

export default app;
