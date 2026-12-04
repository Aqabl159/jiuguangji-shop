import pool from '../config/db.js';

// GET /api/categories —— 分类扁平列表（含子分类），供前台筛选面板与后台表单使用
export async function list(req, res) {
  const [rows] = await pool.query(
    'SELECT category_id, name, parent_id, sort FROM category ORDER BY sort ASC, category_id ASC'
  );
  res.json({ list: rows, total: rows.length });
}
