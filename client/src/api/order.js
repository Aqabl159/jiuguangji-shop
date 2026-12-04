import request from './request.js';

// 订单接口（全部需要登录）
export function createOrder(data) {
  return request.post('/orders', data);
}

export function fetchOrders(params) {
  return request.get('/orders', { params });
}

export function fetchOrder(id) {
  return request.get(`/orders/${id}`);
}

export function payOrder(id) {
  return request.post(`/orders/${id}/pay`);
}

export function cancelOrder(id) {
  return request.post(`/orders/${id}/cancel`);
}

export function confirmOrder(id) {
  return request.post(`/orders/${id}/confirm`);
}
