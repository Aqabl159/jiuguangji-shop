import pool from '../config/db.js';

// 商品浏览控制器（公开）：
// 列表支持关键词 + 按品类组合筛选 + 排序 + 分页；详情聚合成色字典、图片与检测项
// 所有查询均为参数化拼接，仅 on_sale 商品对外可见

// GET /api/products —— 商品列表
export async function list(req, res) {
  const {
    keyword, category_id, product_type, brand,
    priceMin, priceMax, frame_format, condition_grade_code, iso,
    accessory_type, compatible,
    sort, page = 1, pageSize = 8,
  } = req.query;

  const where = ["p.status = 'on_sale'"];
  const params = [];

  if (keyword) {
    where.push('(p.title LIKE ? OR p.brand LIKE ? OR p.model LIKE ?)');
    const k = `%${keyword}%`;
    params.push(k, k, k);
  }
  if (category_id) {
    where.push('p.category_id = ?');
    params.push(Number(category_id));
  }
  if (product_type) {
    where.push('p.product_type = ?');
    params.push(String(product_type));
  }
  if (brand) {
    where.push('p.brand = ?');
    params.push(String(brand));
  }
  if (priceMin !== undefined && priceMin !== '') {
    where.push('p.price >= ?');
    params.push(Number(priceMin));
  }
  if (priceMax !== undefined && priceMax !== '') {
    where.push('p.price <= ?');
    params.push(Number(priceMax));
  }
  if (frame_format) {
    where.push('p.frame_format = ?');
    params.push(String(frame_format));
  }
  if (condition_grade_code) {
    where.push('p.condition_grade_code = ?');
    params.push(String(condition_grade_code));
  }
  if (iso) {
    where.push('p.iso = ?');
    params.push(Number(iso));
  }
  if (accessory_type) {
    where.push('p.accessory_type = ?');
    params.push(String(accessory_type));
  }
  if (compatible) {
    where.push('p.compatible_model LIKE ?');
    params.push(`%${compatible}%`);
  }

  const orderBy =
    sort === 'price_asc' ? 'p.price ASC, p.created_at DESC'
    : sort === 'price_desc' ? 'p.price DESC, p.created_at DESC'
    : 'p.created_at DESC, p.product_id DESC';
  const limit = Math.min(Math.max(Number(pageSize) || 8, 1), 50);
  const offset = (Math.max(Number(page) || 1, 1) - 1) * limit;
  const whereSql = where.join(' AND ');

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM product p WHERE ${whereSql}`,
    params
  );
  const [rows] = await pool.query(
    `SELECT p.* FROM product p WHERE ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  // DECIMAL 默认以字符串返回，转成数字以对齐前端展示
  res.json({
    list: rows.map((r) => ({ ...r, price: Number(r.price) })),
    total: countRows[0].total,
  });
}

// GET /api/products/:id —— 商品详情（成色字典 JOIN + 图片 + 检测项）
export async function detail(req, res) {
  const id = Number(req.params.id);
  const [rows] = await pool.query(
    `SELECT p.*, g.grade_name, g.appearance_desc, g.function_desc, g.accessory_desc
     FROM product p
     LEFT JOIN condition_grade g ON g.grade_code = p.condition_grade_code
     WHERE p.product_id = ? AND p.status = 'on_sale'`,
    [id]
  );
  const row = rows[0];
  if (!row) {
    throw { status: 404, message: '商品不存在或已下架' };
  }

  const [imgRows] = await pool.query(
    'SELECT url FROM product_image WHERE product_id = ? ORDER BY sort ASC',
    [id]
  );
  const [itemRows] = await pool.query(
    'SELECT item_name, result, note FROM inspection_item WHERE product_id = ? ORDER BY item_id ASC',
    [id]
  );

  // 返回形态与前端 mock 完全一致：images 为路径数组、grade 为驼峰对象
  const { grade_name, appearance_desc, function_desc, accessory_desc, ...product } = row;
  res.json({
    ...product,
    price: Number(product.price),
    images: imgRows.map((i) => i.url),
    inspection_items: itemRows,
    grade: grade_name
      ? {
          name: grade_name,
          appearanceDesc: appearance_desc,
          functionDesc: function_desc,
          accessoryDesc: accessory_desc,
        }
      : null,
  });
}
