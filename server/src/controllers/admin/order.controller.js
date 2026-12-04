import pool from '../../config/db.js';
import { attachItems, shape } from '../order.controller.js';

// 后台订单管理（/api/admin/orders，路由已挂 auth + requireAdmin）

// GET /api/admin/orders —— 全部订单列表（单号/用户名关键词 + 状态筛选 + 分页）
export async function list(req, res) {
  const { keyword, status, page = 1, pageSize = 10 } = req.query;

  const where = ['1=1'];
  const params = [];
  if (keyword) {
    where.push('(o.order_no LIKE ? OR u.username LIKE ?)');
    const k = `%${keyword}%`;
    params.push(k, k);
  }
  if (status) {
    where.push('o.status = ?');
    params.push(String(status));
  }
  const limit = Math.min(Math.max(Number(pageSize) || 10, 1), 50);
  const offset = (Math.max(Number(page) || 1, 1) - 1) * limit;
  const whereSql = where.join(' AND ');

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM \`order\` o JOIN \`user\` u ON u.user_id = o.user_id WHERE ${whereSql}`,
    params
  );
  const [rows] = await pool.query(
    `SELECT o.*, u.username, EXISTS(SELECT 1 FROM review r WHERE r.order_id = o.order_id) AS reviewed
     FROM \`order\` o
     JOIN \`user\` u ON u.user_id = o.user_id
     WHERE ${whereSql}
     ORDER BY o.created_at DESC, o.order_id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const itemsMap = await attachItems(rows);
  res.json({
    list: rows.map((o) => shape(o, itemsMap[o.order_id] || [])),
    total: countRows[0].total,
  });
}

// GET /api/admin/orders/:id —— 订单详情（含下架/删除商品快照）
export async function detail(req, res) {
  const id = Number(req.params.id);
  const [rows] = await pool.query(
    `SELECT o.*, u.username, EXISTS(SELECT 1 FROM review r WHERE r.order_id = o.order_id) AS reviewed
     FROM \`order\` o
     JOIN \`user\` u ON u.user_id = o.user_id
     WHERE o.order_id = ?`,
    [id]
  );
  if (!rows[0]) throw { status: 404, message: '订单不存在' };
  const itemsMap = await attachItems(rows);
  res.json(shape(rows[0], itemsMap[rows[0].order_id] || []));
}

// POST /api/admin/orders/:id/ship —— 发货：paid → shipped（事务 + 行锁防重复发货）
export async function ship(req, res) {
  const id = Number(req.params.id);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      'SELECT status FROM `order` WHERE order_id = ? FOR UPDATE',
      [id]
    );
    if (!rows[0]) throw { status: 404, message: '订单不存在' };
    if (rows[0].status !== 'paid') {
      throw { status: 400, message: '仅已付款订单可发货' };
    }
    await conn.query(
      "UPDATE `order` SET status = 'shipped', shipped_at = NOW() WHERE order_id = ?",
      [id]
    );
    await conn.commit();
    res.json({ message: '已发货' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
