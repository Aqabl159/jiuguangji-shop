import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

// 认证控制器：注册 / 登录 / 当前用户信息
// 校验以本层为准（防绕过），前端只做交互提示；抛错统一 throw { status, message }

const PHONE_RE = /^1[3-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 签发 JWT：payload 携带用户 ID 与角色，路由守卫与后台鉴权依赖 role 字段
function signToken(user) {
  return jwt.sign(
    { userId: user.user_id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES || '7d' }
  );
}

// 脱敏：对外一律不含 password_hash
function toPublic(user) {
  return {
    userId: user.user_id,
    username: user.username,
    phone: user.phone,
    email: user.email,
    role: user.role,
    status: user.status,
  };
}

// POST /api/auth/register —— 注册（支持手机号或邮箱二选一）
export async function register(req, res) {
  const { username, password, phone, email } = req.body || {};
  const name = String(username || '').trim();

  if (!name || name.length < 3 || name.length > 20) {
    throw { status: 400, message: '用户名长度需为 3-20 位' };
  }
  if (!password || String(password).length < 6) {
    throw { status: 400, message: '密码至少 6 位' };
  }
  if (!phone && !email) {
    throw { status: 400, message: '请填写手机号或邮箱（二选一）' };
  }
  if (phone && !PHONE_RE.test(phone)) {
    throw { status: 400, message: '手机号格式不正确' };
  }
  if (email && !EMAIL_RE.test(email)) {
    throw { status: 400, message: '邮箱格式不正确' };
  }

  // 用户名唯一性：先查后插，UNIQUE 约束兜底并发场景
  const [exists] = await pool.query('SELECT user_id FROM `user` WHERE username = ?', [name]);
  if (exists.length > 0) {
    throw { status: 409, message: '用户名已被注册' };
  }

  const hash = await bcrypt.hash(String(password), 10);
  let result;
  try {
    [result] = await pool.query(
      'INSERT INTO `user` (username, password_hash, phone, email) VALUES (?, ?, ?, ?)',
      [name, hash, phone || null, email || null]
    );
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw { status: 409, message: '用户名已被注册' };
    }
    throw err;
  }

  const [rows] = await pool.query('SELECT * FROM `user` WHERE user_id = ?', [result.insertId]);
  const user = rows[0];
  // 注册即登录：直接签发令牌
  res.status(201).json({ token: signToken(user), user: toPublic(user) });
}

// POST /api/auth/login —— 登录
export async function login(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) {
    throw { status: 400, message: '请输入用户名和密码' };
  }

  const [rows] = await pool.query('SELECT * FROM `user` WHERE username = ?', [String(username).trim()]);
  const user = rows[0];
  // 用户不存在与密码错误返回同一提示，避免泄露注册信息
  if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
    throw { status: 401, message: '用户名或密码错误' };
  }
  if (user.status === 'disabled') {
    throw { status: 403, message: '账号已被禁用，请联系管理员' };
  }

  res.json({ token: signToken(user), user: toPublic(user) });
}

// GET /api/auth/me —— 当前登录用户信息（挂 auth 中间件）
export async function me(req, res) {
  const [rows] = await pool.query('SELECT * FROM `user` WHERE user_id = ?', [req.user.userId]);
  if (!rows[0]) {
    throw { status: 401, message: '用户不存在' };
  }
  res.json(toPublic(rows[0]));
}
