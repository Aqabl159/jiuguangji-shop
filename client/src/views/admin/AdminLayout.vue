<template>
  <div class="admin-layout">
    <!-- 侧边导航 -->
    <aside class="admin-sider">
      <p class="admin-logo">旧光集<span class="admin-logo__sub">后台管理</span></p>
      <nav class="admin-nav" aria-label="后台导航">
        <router-link
          to="/admin/products"
          class="admin-nav__item"
          :class="{ 'admin-nav__item--active': route.path.startsWith('/admin/products') }"
        >
          <el-icon><Goods /></el-icon>商品管理
        </router-link>
        <router-link
          to="/admin/orders"
          class="admin-nav__item"
          :class="{ 'admin-nav__item--active': route.path.startsWith('/admin/orders') }"
        >
          <el-icon><List /></el-icon>订单管理
        </router-link>
        <button type="button" class="admin-nav__item" @click="todo('分类管理')">
          <el-icon><Files /></el-icon>分类管理
        </button>
        <button type="button" class="admin-nav__item" @click="todo('用户管理')">
          <el-icon><User /></el-icon>用户管理
        </button>
      </nav>
      <router-link to="/" class="admin-nav__item admin-nav__item--home">
        <el-icon><Shop /></el-icon>返回前台
      </router-link>
    </aside>

    <!-- 主区域 -->
    <div class="admin-main">
      <header class="admin-header">
        <h1 class="admin-header__title">{{ route.path.startsWith('/admin/orders') ? '订单管理' : '商品管理' }}</h1>
        <div class="admin-header__user">
          <span class="admin-header__name">{{ userStore.userInfo?.username || '管理员' }}</span>
          <el-button size="small" @click="onLogout">退出登录</el-button>
        </div>
      </header>
      <main class="admin-body">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useUserStore } from '../../stores/user.js';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

// 分类/订单/用户管理为阶段 3.3 / 5 内容，先占位
function todo(name) {
  ElMessage.info(`${name}待接入（后续阶段开放）`);
}

function onLogout() {
  userStore.logout();
  ElMessage.success('已退出登录');
  router.replace('/');
}
</script>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
  background: var(--paper);
  /* 后台主色调沿用复古赭色 */
  --el-color-primary: var(--accent);
}
.admin-sider {
  width: 220px;
  flex: none;
  display: flex;
  flex-direction: column;
  background: var(--ink);
  color: var(--paper);
  padding: var(--sp-5) 0;
}
.admin-logo {
  font-family: var(--font-display);
  font-size: var(--fs-lg);
  font-weight: 700;
  letter-spacing: 0.12em;
  text-align: center;
  padding: 0 var(--sp-4) var(--sp-5);
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  margin-bottom: var(--sp-4);
}
.admin-logo__sub {
  display: block;
  font-size: var(--fs-xs);
  letter-spacing: 0.3em;
  color: rgba(255, 255, 255, 0.55);
  margin-top: var(--sp-1);
}
.admin-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 var(--sp-3);
  flex: 1;
}
.admin-nav__item {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: 10px 14px;
  color: rgba(255, 255, 255, 0.72);
  background: none;
  border: 0;
  border-radius: var(--radius);
  font-size: var(--fs-sm);
  text-align: left;
  cursor: pointer;
  text-decoration: none;
  transition: background var(--dur) var(--ease), color var(--dur) var(--ease);
}
.admin-nav__item:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}
.admin-nav__item--active {
  background: var(--accent);
  color: #fff;
}
.admin-nav__item--home {
  margin-top: var(--sp-3);
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 0;
  padding-top: var(--sp-4);
}
.admin-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--sp-3) var(--sp-6);
  background: var(--surface);
  border-bottom: 1px solid var(--line);
}
.admin-header__title {
  font-size: var(--fs-lg);
  letter-spacing: 0.08em;
}
.admin-header__user {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.admin-header__name {
  font-size: var(--fs-sm);
  color: var(--ink-soft);
}
.admin-body {
  flex: 1;
  padding: var(--sp-6);
}
</style>
