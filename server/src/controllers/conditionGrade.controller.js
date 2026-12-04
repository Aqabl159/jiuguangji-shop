import pool from '../config/db.js';

// GET /api/condition-grades —— 五档成色字典，全站口径唯一来源
export async function list(req, res) {
  const [rows] = await pool.query(
    'SELECT grade_code, grade_name, appearance_desc, function_desc, accessory_desc FROM condition_grade ORDER BY grade_code DESC'
  );
  res.json({ list: rows, total: rows.length });
}
