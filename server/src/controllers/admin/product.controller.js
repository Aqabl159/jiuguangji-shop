import pool from '../../config/db.js';

// 后台商品管理控制器（/api/admin/products，路由已挂 auth + requireAdmin）
// 按 product_type 动态校验垂直字段，非对应品类字段强制为 null；
// 商品 + 检测项 + 图片的多表写入使用事务保证一致性

const TYPE_CATEGORY = { camera: 1, film: 2, accessory: 3 };
const FRAME_FORMATS = ['135', '120', 'instant', 'other'];
const SHUTTER_STATUSES = ['normal', 'slow', 'abnormal'];
const SOURCES = ['personal', 'merchant_checked'];
const RESULTS = ['normal', 'abnormal', 'untested'];
// 二手相机检测项为固定六项（与前台检测报告表格一致）
const INSPECTION_ITEMS = ['快门', '测光', '取景器', '对焦', '漏光', '外观'];

const PRODUCT_COLS = [
  'category_id', 'product_type', 'title', 'brand', 'main_image', 'price', 'stock',
  'status', 'model', 'frame_format', 'shutter_count', 'shutter_status',
  'condition_grade_code', 'source', 'detect_summary', 'iso', 'expiry_date',
  'storage_note', 'accessory_type', 'compatible_model', 'is_new',
];

// 校验请求体并归一化为入库结构；失败统一 throw { status: 400, message }
function validateProduct(body) {
  const b = body || {};
  const type = b.product_type;
  if (!TYPE_CATEGORY[type]) {
    throw { status: 400, message: '商品品类不正确' };
  }

  const data = {
    category_id: TYPE_CATEGORY[type],
    product_type: type,
    title: String(b.title || '').trim(),
    brand: String(b.brand || '').trim(),
    price: Number(b.price),
    stock: Number(b.stock ?? 0),
    status: b.status === 'off_shelf' ? 'off_shelf' : 'on_sale',
    model: null, frame_format: null, shutter_count: null, shutter_status: null,
    condition_grade_code: null, source: null, detect_summary: null,
    iso: null, expiry_date: null, storage_note: null,
    accessory_type: null, compatible_model: null, is_new: null,
    inspection_items: null,
  };

  if (!data.title) throw { status: 400, message: '请填写商品标题' };
  if (data.title.length > 200) throw { status: 400, message: '标题不能超过 200 字' };
  if (!data.brand) throw { status: 400, message: '请填写品牌' };
  if (!Number.isFinite(data.price) || data.price <= 0) {
    throw { status: 400, message: '价格需为大于 0 的数字' };
  }
  if (!Number.isInteger(data.stock) || data.stock < 0) {
    throw { status: 400, message: '库存需为不小于 0 的整数' };
  }

  if (type === 'camera') {
    data.model = String(b.model || '').trim();
    if (!data.model) throw { status: 400, message: '请填写相机型号' };
    if (!FRAME_FORMATS.includes(b.frame_format)) throw { status: 400, message: '画幅规格不正确' };
    data.frame_format = b.frame_format;
    if (!SHUTTER_STATUSES.includes(b.shutter_status)) throw { status: 400, message: '快门状态不正确' };
    data.shutter_status = b.shutter_status;
    if (!SOURCES.includes(b.source)) throw { status: 400, message: '器材来源不正确' };
    data.source = b.source;
    if (!b.condition_grade_code) throw { status: 400, message: '请选择成色等级' };
    data.condition_grade_code = b.condition_grade_code;
    if (b.shutter_count !== null && b.shutter_count !== undefined && b.shutter_count !== '') {
      const sc = Number(b.shutter_count);
      if (!Number.isInteger(sc) || sc < 0) throw { status: 400, message: '快门数需为非负整数' };
      data.shutter_count = sc;
    }
    data.detect_summary = String(b.detect_summary || '').trim() || null;
    // 六项固定检测项：未提交的项默认「未检」
    const items = Array.isArray(b.inspection_items) ? b.inspection_items : [];
    data.inspection_items = INSPECTION_ITEMS.map((name) => {
      const row = items.find((i) => i.item_name === name) || {};
      const result = RESULTS.includes(row.result) ? row.result : 'untested';
      return { item_name: name, result, note: String(row.note || '').trim() || null };
    });
  } else if (type === 'film') {
    const iso = Number(b.iso);
    if (![100, 200, 400, 800, 1600].includes(iso)) {
      throw { status: 400, message: '感光度需为 100/200/400/800/1600 之一' };
    }
    data.iso = iso;
    if (b.frame_format !== '135' && b.frame_format !== '120') {
      throw { status: 400, message: '请选择画幅规格（135 / 120）' };
    }
    data.frame_format = b.frame_format;
    if (!b.expiry_date || !/^\d{4}-\d{2}-\d{2}$/.test(b.expiry_date)) {
      throw { status: 400, message: '请选择有效期' };
    }
    data.expiry_date = b.expiry_date;
    if (!String(b.storage_note || '').trim()) throw { status: 400, message: '请填写储存条件' };
    data.storage_note = String(b.storage_note).trim();
  } else {
    data.accessory_type = String(b.accessory_type || '').trim();
    if (!data.accessory_type) throw { status: 400, message: '请填写配件类型' };
    data.compatible_model = String(b.compatible_model || '').trim() || null;
    if (![0, 1, '0', '1'].includes(b.is_new)) throw { status: 400, message: '请选择新旧状态' };
    data.is_new = Number(b.is_new);
    if (data.is_new === 0) {
      if (!b.condition_grade_code) throw { status: 400, message: '二手配件需选择成色等级' };
      data.condition_grade_code = b.condition_grade_code;
    }
  }

  // 图片：仅接受 /uploads/ 开头的已上传路径
  data.images = (Array.isArray(b.images) ? b.images : []).filter(
    (u) => typeof u === 'string' && u.startsWith('/uploads/')
  );
  data.main_image = data.images[0] || null;

  return data;
}

// 校验成色等级存在于字典表
async function checkGrade(gradeCode) {
  if (!gradeCode) return;
  const [rows] = await pool.query(
    'SELECT grade_code FROM condition_grade WHERE grade_code = ?',
    [gradeCode]
  );
  if (!rows.length) throw { status: 400, message: '成色等级不存在' };
}

// 在事务连接上写入图片与检测项（创建与更新共用）
async function insertChildren(conn, productId, data) {
  for (let i = 0; i < data.images.length; i++) {
    await conn.query(
      'INSERT INTO product_image (product_id, url, sort) VALUES (?, ?, ?)',
      [productId, data.images[i], i + 1]
    );
  }
  if (data.inspection_items) {
    for (const it of data.inspection_items) {
      await conn.query(
        'INSERT INTO inspection_item (product_id, item_name, result, note) VALUES (?, ?, ?, ?)',
        [productId, it.item_name, it.result, it.note]
      );
    }
  }
}

// GET /api/admin/products —— 全状态列表（关键词/品类/状态筛选 + 分页）
export async function list(req, res) {
  const { keyword, product_type, status, page = 1, pageSize = 10 } = req.query;

  const where = ['1=1'];
  const params = [];
  if (keyword) {
    where.push('(title LIKE ? OR brand LIKE ? OR model LIKE ?)');
    const k = `%${keyword}%`;
    params.push(k, k, k);
  }
  if (product_type) {
    where.push('product_type = ?');
    params.push(String(product_type));
  }
  if (status === 'on_sale' || status === 'off_shelf') {
    where.push('status = ?');
    params.push(status);
  }

  const limit = Math.min(Math.max(Number(pageSize) || 10, 1), 100);
  const offset = (Math.max(Number(page) || 1, 1) - 1) * limit;
  const whereSql = where.join(' AND ');

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM product WHERE ${whereSql}`,
    params
  );
  const [rows] = await pool.query(
    `SELECT * FROM product WHERE ${whereSql} ORDER BY created_at DESC, product_id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  res.json({
    list: rows.map((r) => ({ ...r, price: Number(r.price) })),
    total: countRows[0].total,
  });
}

// GET /api/admin/products/:id —— 编辑用详情（含下架商品、图片、检测项）
export async function detail(req, res) {
  const id = Number(req.params.id);
  const [rows] = await pool.query('SELECT * FROM product WHERE product_id = ?', [id]);
  if (!rows[0]) throw { status: 404, message: '商品不存在' };

  const [imgRows] = await pool.query(
    'SELECT url FROM product_image WHERE product_id = ? ORDER BY sort ASC',
    [id]
  );
  const [itemRows] = await pool.query(
    'SELECT item_name, result, note FROM inspection_item WHERE product_id = ? ORDER BY item_id ASC',
    [id]
  );
  res.json({
    ...rows[0],
    price: Number(rows[0].price),
    images: imgRows.map((i) => i.url),
    inspection_items: itemRows,
  });
}

// POST /api/admin/products —— 新建（事务：商品 + 检测项 + 图片）
export async function create(req, res) {
  const data = validateProduct(req.body);
  await checkGrade(data.condition_grade_code);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const vals = PRODUCT_COLS.map((c) => (data[c] !== undefined ? data[c] : null));
    const [r] = await conn.query(
      `INSERT INTO product (${PRODUCT_COLS.join(', ')}) VALUES (${PRODUCT_COLS.map(() => '?').join(', ')})`,
      vals
    );
    await insertChildren(conn, r.insertId, data);
    await conn.commit();
    res.status(201).json({ message: '商品已创建', product_id: r.insertId });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// PUT /api/admin/products/:id —— 编辑（事务：更新商品，重建检测项与图片）
export async function update(req, res) {
  const id = Number(req.params.id);
  const [exist] = await pool.query('SELECT product_id FROM product WHERE product_id = ?', [id]);
  if (!exist.length) throw { status: 404, message: '商品不存在' };

  const data = validateProduct(req.body);
  await checkGrade(data.condition_grade_code);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const vals = PRODUCT_COLS.map((c) => (data[c] !== undefined ? data[c] : null));
    await conn.query(
      `UPDATE product SET ${PRODUCT_COLS.map((c) => `${c} = ?`).join(', ')} WHERE product_id = ?`,
      [...vals, id]
    );
    await conn.query('DELETE FROM product_image WHERE product_id = ?', [id]);
    await conn.query('DELETE FROM inspection_item WHERE product_id = ?', [id]);
    await insertChildren(conn, id, data);
    await conn.commit();
    res.json({ message: '商品已更新' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// PATCH /api/admin/products/:id/status —— 上/下架
export async function updateStatus(req, res) {
  const id = Number(req.params.id);
  const status = req.body?.status;
  if (status !== 'on_sale' && status !== 'off_shelf') {
    throw { status: 400, message: '状态值不正确' };
  }
  const [r] = await pool.query('UPDATE product SET status = ? WHERE product_id = ?', [status, id]);
  if (!r.affectedRows) throw { status: 404, message: '商品不存在' };
  res.json({ message: status === 'on_sale' ? '已上架' : '已下架' });
}

// DELETE /api/admin/products/:id —— 删除（检测项/图片表已级联）
export async function remove(req, res) {
  const id = Number(req.params.id);
  const [r] = await pool.query('DELETE FROM product WHERE product_id = ?', [id]);
  if (!r.affectedRows) throw { status: 404, message: '商品不存在' };
  res.json({ message: '商品已删除' });
}
