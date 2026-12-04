import request from './request.js';

// 商品浏览接口：列表（组合筛选 + 分页）与详情
export function fetchProducts(params) {
  return request.get('/products', { params });
}

export function fetchProduct(id) {
  return request.get(`/products/${id}`);
}
