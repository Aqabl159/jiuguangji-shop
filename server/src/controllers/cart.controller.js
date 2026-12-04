import pool from '../config/db.js';

// 购物车控制器（全部挂 auth）：同一用户同一商品唯一（UNIQUE 键兜底），
// 返回形态与前台 mock 一致：{ cart_id, product_id, quantity, title, main_image, price, stock }

// GET /api/cart —— 购物车列表（JOIN 商品当前价/库存/标题/主图）
export async function list(req, res) {
  const userId = req.user.userId;
  const [rows] = await pool.query(
    `SELECT c.cart_id, c.product_id, c.quantity,
            p.title, p.main_image, p.price, p.stock, p.status
     FROM cart c
     JOIN product p ON p.product_id = c.product_id
     WHERE c.user_id = ?
     ORDER BY c.cart_id DESC`,
    [userId]
  );
  res.json({
    list: rows.map((r) => ({ ...r, price: Number(r.price) })),
    total: rows.length,
  });
}

// POST /api/cart —— 加入购物车（同一商品数量累加，不超过库存）
export async function add(req, res) {
  const userId = req.user.userId;
  const productId = Number(req.body?.productId);
  const quantity = Number(req.body?.quantity ?? 1);
  if (!Number.isInteger(productId) || productId <= 0) {
    throw { status: 400, message: '商品参数不正确' };
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw { status: 400, message: '数量至少为 1' };
  }

  const [rows] = await pool.query(
    'SELECT stock, status FROM product WHERE product_id = ?',
    [productId]
  );
  if (!rows[0] || rows[0].status !== 'on_sale') {
    throw { status: 400, message: '商品不存在或已下架' };
  }

  const [cur] = await pool.query(
    'SELECT quantity FROM cart WHERE user_id = ? AND product_id = ?',
    [userId, productId]
  );
  const total = (cur[0]?.quantity || 0) + quantity;
  if (total > rows[0].stock) {
    throw { status: 400, message: `库存不足（仅剩 ${rows[0].stock} 件）` };
  }

  await pool.query(
    `INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = ?`,
    [userId, productId, total, total]
  );
  res.json({ message: '已加入购物车' });
}

// PUT /api/cart/:productId —— 修改数量（0 视为移除），不超过库存
export async function updateQuantity(req, res) {
  const userId = req.user.userId;
  const productId = Number(req.params.productId);
  const quantity = Number(req.body?.quantity);
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw { status: 400, message: '数量不正确' };
  }

  if (quantity === 0) {
    await pool.query(
      'DELETE FROM cart WHERE user_id = ? AND product_id = ?',
      [userId, productId]
    );
    return res.json({ message: '已从购物车移除' });
  }

  const [rows] = await pool.query(
    "SELECT stock FROM product WHERE product_id = ? AND status = 'on_sale'",
    [productId]
  );
  if (!rows[0]) throw { status: 400, message: '商品不存在或已下架' };
  if (quantity > rows[0].stock) {
    throw { status: 400, message: `库存不足（仅剩 ${rows[0].stock} 件）` };
  }

  const [r] = await pool.query(
    'UPDATE cart SET quantity = ? WHERE user_id = ? AND product_id = ?',
    [quantity, userId, productId]
  );
  if (!r.affectedRows) throw { status: 404, message: '购物车中无此商品' };
  res.json({ message: '数量已更新' });
}

// DELETE /api/cart/:productId —— 移除
export async function remove(req, res) {
  const userId = req.user.userId;
  const productId = Number(req.params.productId);
  const [r] = await pool.query(
    'DELETE FROM cart WHERE user_id = ? AND product_id = ?',
    [userId, productId]
  );
  if (!r.affectedRows) throw { status: 404, message: '购物车中无此商品' };
  res.json({ message: '已从购物车移除' });
}
