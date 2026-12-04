<template>
  <div class="container product-list">
    <!-- 页头 -->
    <div class="page-head">
      <BreadcrumbNav :items="[{ label: '全部商品' }]" />
      <h1 class="page-head__title">{{ pageTitle }}</h1>
      <p class="product-list__count">共 {{ total }} 件器材</p>
    </div>

    <!-- 搜索条 -->
    <div class="product-list__search">
      <input
        v-model="keyword"
        type="search"
        class="input"
        placeholder="搜索器材标题、品牌或型号"
        aria-label="搜索器材"
        @keyup.enter="onSearch"
      />
      <button type="button" class="btn btn-primary" @click="onSearch">搜索</button>
    </div>

    <!-- 分类 Tab -->
    <div class="tab-bar" role="tablist" aria-label="器材分类">
      <router-link
        v-for="tab in tabs"
        :key="tab.type"
        :to="{ path: '/products', query: tab.type ? { type: tab.type } : {} }"
        class="tab-item"
        :class="{ 'tab-item--active': tab.type === currentType }"
      >{{ tab.label }}</router-link>
    </div>

    <div class="product-list__layout">
      <!-- 筛选面板 -->
      <aside class="filter-panel perforated-card" aria-label="筛选条件">
        <h2 class="filter-panel__title">筛选</h2>
        <div v-for="group in filterGroups" :key="group.key" class="filter-group">
          <p class="filter-title">{{ group.title }}</p>
          <button
            v-for="opt in group.options"
            :key="opt.value"
            type="button"
            class="filter-option"
            :class="{ 'filter-option--active': isActive(group.key, opt.value) }"
            :aria-pressed="isActive(group.key, opt.value)"
            @click="onFilter(group.key, opt.value)"
          >{{ opt.label }}</button>
        </div>
      </aside>

      <!-- 商品网格 -->
      <div class="product-list__main">
        <p v-if="loading" class="product-list__loading">正在冲洗底片…</p>
        <div v-else-if="list.length" class="product-grid">
          <ProductCard v-for="p in list" :key="p.product_id" :product="p" />
        </div>
        <EmptyState v-else title="没有找到符合条件的器材" hint="换个分类或关键词试试" />

        <!-- 分页 -->
        <nav v-if="totalPages > 1" class="pagination" aria-label="分页">
          <button
            type="button"
            class="page-btn"
            :disabled="currentPage <= 1"
            aria-label="上一页"
            @click="onPage(currentPage - 1)"
          >‹</button>
          <button
            v-for="n in pageNumbers"
            :key="n"
            type="button"
            class="page-btn"
            :class="{ 'page-btn--active': n === currentPage }"
            :aria-current="n === currentPage ? 'page' : undefined"
            @click="onPage(n)"
          >{{ n }}</button>
          <button
            type="button"
            class="page-btn"
            :disabled="currentPage >= totalPages"
            aria-label="下一页"
            @click="onPage(currentPage + 1)"
          >›</button>
        </nav>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BreadcrumbNav from '../components/BreadcrumbNav.vue';
import ProductCard from '../components/ProductCard.vue';
import EmptyState from '../components/EmptyState.vue';
import { categories, getCategoryByType } from '../mock/categories.js';
import { filterOptions } from '../mock/dicts.js';
import { fetchProducts } from '../api/product.js';

const PAGE_SIZE = 8;

const route = useRoute();
const router = useRouter();

const tabs = [{ label: '全部', type: '' }, ...categories.map((c) => ({ label: c.name, type: c.type }))];

const currentType = computed(() => route.query.type || '');
const pageTitle = computed(() => {
  if (!currentType.value) return '全部器材';
  return getCategoryByType(currentType.value)?.name || '全部器材';
});
const filterGroups = computed(() => filterOptions[currentType.value || 'all']);

// ---- 数据加载：路由 query 是筛选状态的唯一事实源（可分享、可回退） ----
const list = ref([]);
const total = ref(0);
const loading = ref(false);

function buildParams() {
  const q = route.query;
  const p = { page: Number(q.page) || 1, pageSize: PAGE_SIZE };
  if (q.type) p.product_type = q.type;
  if (q.keyword) p.keyword = q.keyword;
  if (q.brand) p.brand = q.brand;
  if (q.frame_format) p.frame_format = q.frame_format;
  if (q.grade) p.condition_grade_code = q.grade;
  if (q.iso) p.iso = q.iso;
  if (q.accessory_type) p.accessory_type = q.accessory_type;
  if (q.compatible) p.compatible = q.compatible;
  if (q.price) {
    const [min, max] = String(q.price).split('-');
    if (min) p.priceMin = min;
    if (max) p.priceMax = max;
  }
  return p;
}

async function load() {
  loading.value = true;
  try {
    const data = await fetchProducts(buildParams());
    list.value = data.list;
    total.value = data.total;
  } catch {
    list.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

watch(() => route.query, load, { immediate: true });

// ---- 交互：所有状态变化都写回 URL，再统一触发加载 ----
const keyword = ref('');
watch(
  () => route.query.keyword,
  (v) => {
    keyword.value = v || '';
  },
  { immediate: true }
);

function onSearch() {
  const query = { ...route.query };
  const kw = keyword.value.trim();
  if (kw) query.keyword = kw;
  else delete query.keyword;
  delete query.page;
  router.push({ path: '/products', query });
}

function isActive(key, value) {
  return String(route.query[key] || '') === String(value);
}

function onFilter(key, value) {
  const query = { ...route.query };
  if (isActive(key, value)) delete query[key];
  else query[key] = value;
  delete query.page;
  router.push({ path: '/products', query });
}

const currentPage = computed(() => Number(route.query.page) || 1);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)));
const pageNumbers = computed(() => {
  const last = totalPages.value;
  const cur = currentPage.value;
  const pages = new Set([1, last, cur - 1, cur, cur + 1]);
  return [...pages].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
});

function onPage(n) {
  const query = { ...route.query };
  if (n <= 1) delete query.page;
  else query.page = String(n);
  router.push({ path: '/products', query });
}
</script>

<style scoped>
.product-list__count {
  margin-top: var(--sp-2);
  font-family: var(--font-mono);
  font-size: var(--fs-xs);
  color: var(--ink-faint);
}
.product-list__search {
  display: flex;
  gap: var(--sp-3);
  margin: var(--sp-4) 0 var(--sp-5);
}
.product-list__search .input { max-width: 420px; }
.product-list__layout {
  display: grid;
  grid-template-columns: 232px 1fr;
  gap: var(--sp-5);
  margin-top: var(--sp-5);
}
.filter-panel {
  align-self: start;
  padding: var(--sp-4) var(--sp-5);
}
.filter-panel__title {
  font-size: var(--fs-md);
  letter-spacing: 0.08em;
  padding-bottom: var(--sp-3);
  border-bottom: 1px solid var(--line);
}
.filter-option--active {
  background: var(--paper-deep);
  color: var(--accent);
  font-weight: 600;
}
.product-list__loading {
  padding: var(--sp-6) 0;
  text-align: center;
  font-family: var(--font-mono);
  font-size: var(--fs-sm);
  letter-spacing: 0.2em;
  color: var(--ink-faint);
}
@media (max-width: 768px) {
  .product-list__layout { grid-template-columns: 1fr; }
  .product-list__search { flex-direction: column; }
  .product-list__search .input { max-width: none; }
}
</style>
