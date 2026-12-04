import pool from '../config/db.js';
import crypto from 'node:crypto';

// 订单控制器（全部挂 auth）：下单事务防超卖、模拟支付、取消回补库存、确认收货
// 状态机：pending_pay → paid → shipped → completed；pending_pay 可取消 → cancelled

const PHONE_RE = /^1[3-9]\d{9}$/;
// 订单状态推进到哪一步（时间线用）
const STATUS_INDEX = { pending_pay: 1, paid: 2, shipped: 3, completed: 4 };

function genOrderNo() {
  return `JGJ${Date.now()}${crypto.randomInt(1000, 9999)}`;
}

function validateReceiver(body) {
  const name = String(body?.receiver_name || '').trim();
  const phone = String(body?.receiver_phone || '').trim();
  const address = String(body?.receiver_address || '').trim();
  if (!name) throw { status: 400, message: '请填写收货人姓名' };
  if (!PHONE_RE.test(phone)) throw { status: 400, message: '请填写正确的 11 位手机号' };
  if (address.length < 5) throw { status: 400, message: '请填写详细收货地址' };
  return { name, phone, address };
}

// 批量组装订单项（含商品快照信息，商品已删除时用占位文案）
export async function attachItems(orderRows) {
  const ids = orderRows.map((o) => o.order_id);
  const map = {};
  if (!ids.length) return map;
  const [items] = await pool.query(
    `SELECT oi.order_id, oi.product_id, oi.price, oi.quantity, p.title, p.main_image
     FROM order_item oi
     LEFT JOIN product p ON p.product_id = oi.product_id
     WHERE oi.order_id IN (${ids.map(() => '?').join(', ')})
     ORDER BY oi.item_id ASC`,
    ids
  );
  for (const it of items) {
    (map[it.order_id] ||= []).push({
      product_id: it.product_id,
      title: it.title || '（商品已删除）',
      main_image: it.main_image || '',
      price: Number(it.price),
      quantity: it.quantity,
    });
  }
  return map;
}

export function shape(order, items) {
  return {
    ...order,
    total_amount: Number(order.total_amount),
    reviewed: Boolean(order.reviewed),
    items: items || [],
  };
}

// POST /api/orders —— 创建订单
// 事务：逐件 SELECT ... FOR UPDATE 锁库存校验 → 建单 → 扣库存 → 清购物车，任一步失败整体回滚
export async function create(req, res) {
  const userId = req.user.userId;
  const receiver = validateReceiver(req.body);
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
  if (!rawItems.length) throw { status: 400, message: '订单中没有商品' };

  // 归一化：合并同一商品的重复行
  const items = [];
  for (const it of rawItems) {
    const productId = Number(it.productId);
    const quantity = Number(it.quantity);
    if (!Number.isInteger(productId) || productId <= 0) throw { status: 400, message: '商品参数不正确' };
    if (!Number.isInteger(quantity) || quantity < 1) throw { status: 400, message: '数量至少为 1' };
    const exist = items.find((n) => n.productId === productId);
    if (exist) exist.quantity += quantity;
    else items.push({ productId, quantity });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let totalAmount = 0;
    const orderItems = [];
    for (const it of items) {
      // 行级锁：并发下单时对同一商品串行校验，杜绝超卖
      const [rows] = await conn.query(
        'SELECT price, stock, status FROM product WHERE product_id = ? FOR UPDATE',
        [it.productId]
      );
      const p = rows[0];
      if (!p || p.status !== 'on_sale') {
        throw { status: 400, message: '部分商品不存在或已下架，请刷新后重试' };
      }
      if (p.stock < it.quantity) {
        throw { status: 400, message: '库存不足，请调整数量后重试' };
      }
      const price = Number(p.price);
      totalAmount += price * it.quantity;
      orderItems.push({ productId: it.productId, price, quantity: it.quantity });
    }

    const [r] = await conn.query(
      `INSERT INTO \`order\` (order_no, user_id, total_amount, status, receiver_name, receiver_phone, receiver_address)
       VALUES (?, ?, ?, 'pending_pay', ?, ?, ?)`,
      [genOrderNo(), userId, totalAmount, receiver.name, receiver.phone, receiver.address]
    );
    const orderId = r.insertId;

    for (const it of orderItems) {
      await conn.query(
        'INSERT INTO order_item (order_id, product_id, price, quantity) VALUES (?, ?, ?, ?)',
        [orderId, it.productId, it.price, it.quantity]
      );
      await conn.query('UPDATE product SET stock = stock - ? WHERE product_id = ?', [it.quantity, it.productId]);
      await conn.query('DELETE FROM cart WHERE user_id = ? AND product_id = ?', [userId, it.productId]);
    }

    await conn.commit();
    res.status(201).json({ message: '订单已提交', orderId });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// GET /api/orders —— 我的订单列表（状态筛选 + 分页）
export async function list(req, res) {
  const userId = req.user.userId;
  const { status, page = 1, pageSize = 10 } = req.query;

  const where = ['o.user_id = ?'];
  const params = [userId];
  if (status) {
    where.push('o.status = ?');
    params.push(String(status));
  }
  const limit = Math.min(Math.max(Number(pageSize) || 10, 1), 50);
  const offset = (Math.max(Number(page) || 1, 1) - 1) * limit;
  const whereSql = where.join(' AND ');

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM \`order\` o WHERE ${whereSql}`,
    params
  );
  const [rows] = await pool.query(
    `SELECT o.*, EXISTS(SELECT 1 FROM review r WHERE r.order_id = o.order_id) AS reviewed
     FROM \`order\` o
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

// GET /api/orders/:id —— 订单详情（校验归属）
export async function detail(req, res) {
  const userId = req.user.userId;
  const id = Number(req.params.id);
  const [rows] = await pool.query(
    `SELECT o.*, EXISTS(SELECT 1 FROM review r WHERE r.order_id = o.order_id) AS reviewed
     FROM \`order\` o WHERE o.order_id = ? AND o.user_id = ?`,
    [id, userId]
  );
  if (!rows[0]) throw { status: 404, message: '订单不存在' };
  const itemsMap = await attachItems(rows);
  res.json(shape(rows[0], itemsMap[rows[0].order_id] || []));
}

// 通用状态推进（事务 + 行锁 + 状态校验）
async function advanceStatus(orderId, userId, allowedFrom, toState, setSql, args, doneMessage) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      'SELECT status FROM `order` WHERE order_id = ? AND user_id = ? FOR UPDATE',
      [orderId, userId]
    );
    if (!rows[0]) throw { status: 404, message: '订单不存在' };
    if (rows[0].status !== allowedFrom) {
      throw { status: 400, message: `当前状态不可执行该操作` };
    }
    await conn.query(setSql, args);
    await conn.commit();
    return doneMessage;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// POST /api/orders/:id/pay —— 模拟支付：pending_pay → paid
export async function pay(req, res) {
  const id = Number(req.params.id);
  const msg = await advanceStatus(
    id, req.user.userId, 'pending_pay', 'paid',
    "UPDATE `order` SET status = 'paid', paid_at = NOW() WHERE order_id = ?",
    [id], '支付成功'
  );
  res.json({ message: msg });
}

// POST /api/orders/:id/cancel —— 取消：仅 pending_pay，回补库存
export async function cancel(req, res) {
  const userId = req.user.userId;
  const id = Number(req.params.id);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      'SELECT status FROM `order` WHERE order_id = ? AND user_id = ? FOR UPDATE',
      [id, userId]
    );
    if (!rows[0]) throw { status: 404, message: '订单不存在' };
    if (rows[0].status !== 'pending_pay') {
      throw { status: 400, message: '仅待付款订单可取消' };
    }
    const [items] = await conn.query(
      'SELECT product_id, quantity FROM order_item WHERE order_id = ?',
      [id]
    );
    for (const it of items) {
      if (it.product_id != null) {
        await conn.query(
          'UPDATE product SET stock = stock + ? WHERE product_id = ?',
          [it.quantity, it.product_id]
        );
      }
    }
    await conn.query("UPDATE `order` SET status = 'cancelled' WHERE order_id = ?", [id]);
    await conn.commit();
    res.json({ message: '订单已取消，库存已回补' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// POST /api/orders/:id/confirm —— 确认收货：shipped → completed
export async function confirm(req, res) {
  const id = Number(req.params.id);
  const msg = await advanceStatus(
    id, req.user.userId, 'shipped', 'completed',
    "UPDATE `order` SET status = 'completed', completed_at = NOW() WHERE order_id = ?",
    [id], '已确认收货'
  );
  res.json({ message: msg });
}
