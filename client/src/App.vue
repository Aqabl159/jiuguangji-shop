<template>
  <!-- 后台管理使用独立布局（AdminLayout），隐藏前台顶栏与页脚 -->
  <router-view v-if="isAdmin" />
  <template v-else>
    <AppHeader />
    <main class="app-main">
      <router-view />
    </main>
    <AppFooter />
  </template>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import AppHeader from './components/AppHeader.vue';
import AppFooter from './components/AppFooter.vue';

const route = useRoute();
const isAdmin = computed(() => route.path.startsWith('/admin'));
</script>

<style>
#app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.app-main {
  flex: 1;
}
</style>
