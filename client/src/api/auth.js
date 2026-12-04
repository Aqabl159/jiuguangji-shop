import request from './request.js';

// 认证接口：注册 / 登录 / 当前用户信息
// request 实例已统一处理 JWT 携带与 401 登录失效跳转
export function register(data) {
  return request.post('/auth/register', data);
}

export function login(data) {
  return request.post('/auth/login', data);
}

export function me() {
  return request.get('/auth/me');
}
