import { createRouter, createWebHistory } from 'vue-router';

// 前台与后台路由分离：后台统一挂载在 /admin/* 下，
// 由路由守卫校验 JWT 中的角色，控制管理员页面访问。
//
// 购物车/结算/订单均需登录：未登录访问时守卫跳转登录页并携带 redirect 回跳。
const routes = [
  { path: '/', name: 'home', component: () => import('../views/Home.vue') },
  { path: '/products', name: 'products', component: () => import('../views/ProductList.vue') },
  { path: '/products/:id', name: 'product-detail', component: () => import('../views/ProductDetail.vue') },
  { path: '/login', name: 'login', component: () => import('../views/Login.vue') },
  { path: '/register', name: 'register', component: () => import('../views/Register.vue') },
  { path: '/cart', name: 'cart', component: () => import('../views/Cart.vue'), meta: { requiresAuth: true } },
  { path: '/checkout', name: 'checkout', component: () => import('../views/Checkout.vue'), meta: { requiresAuth: true } },
  { path: '/orders', name: 'orders', component: () => import('../views/Orders.vue'), meta: { requiresAuth: true } },
  { path: '/orders/:id', name: 'order-detail', component: () => import('../views/OrderDetail.vue'), meta: { requiresAuth: true } },
  // ============ 后台管理（阶段 2.2：商品管理） ============
  {
    path: '/admin',
    component: () => import('../views/admin/AdminLayout.vue'),
    meta: { requiresAdmin: true },
    children: [
      { path: '', redirect: { name: 'admin-products' } },
      { path: 'products', name: 'admin-products', component: () => import('../views/admin/ProductList.vue') },
      { path: 'products/new', name: 'admin-product-new', component: () => import('../views/admin/ProductEdit.vue') },
      { path: 'products/:id/edit', name: 'admin-product-edit', component: () => import('../views/admin/ProductEdit.vue') },
      { path: 'orders', name: 'admin-orders', component: () => import('../views/admin/OrderList.vue') },
    ],
  },
  // 404 兜底
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFound.vue') },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  // 页面切换回到顶部
  scrollBehavior() {
    return { top: 0 };
  },
});

// 全局路由守卫：
// requiresAuth —— 未登录访问购物车/结算/订单时跳转登录页（登录后回跳）
// requiresAdmin —— 非管理员访问后台时拦截
router.beforeEach((to) => {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');
  if (to.meta.requiresAuth && !token) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.meta.requiresAdmin && role !== 'admin') {
    return { name: 'home' };
  }
  return true;
});

export default router;
