import request from './request.js';

// 购物车接口（全部需要登录，request 拦截器自动携带 JWT）
export function fetchCart() {
  return request.get('/cart');
}

export function addToCart(productId, quantity = 1) {
  return request.post('/cart', { productId, quantity });
}

export function updateCartQuantity(productId, quantity) {
  return request.put(`/cart/${productId}`, { quantity });
}

export function removeCartItem(productId) {
  return request.delete(`/cart/${productId}`);
}
