import request from './request.js';

// 后台管理接口：request 拦截器自动携带 JWT，路由守卫校验管理员角色
export function fetchAdminProducts(params) {
  return request.get('/admin/products', { params });
}

export function fetchAdminProduct(id) {
  return request.get(`/admin/products/${id}`);
}

export function createProduct(data) {
  return request.post('/admin/products', data);
}

export function updateProduct(id, data) {
  return request.put(`/admin/products/${id}`, data);
}

export function updateProductStatus(id, status) {
  return request.patch(`/admin/products/${id}/status`, { status });
}

export function deleteProduct(id) {
  return request.delete(`/admin/products/${id}`);
}

// el-upload 直传地址（headers 里带 token，见 ProductEdit.vue）
export const uploadAction = '/api/admin/upload';

// 后台订单管理（阶段 3.3）
export function fetchAdminOrders(params) {
  return request.get('/admin/orders', { params });
}

export function fetchAdminOrder(id) {
  return request.get(`/admin/orders/${id}`);
}

export function shipOrder(id) {
  return request.post(`/admin/orders/${id}/ship`);
}
