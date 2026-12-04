<template>
  <div class="admin-page">
    <!-- 工具栏：搜索 + 筛选 + 新增 -->
    <div class="admin-toolbar">
      <el-input
        v-model="query.keyword"
        placeholder="搜索标题 / 品牌 / 型号"
        clearable
        class="admin-toolbar__search"
        @keyup.enter="onSearch"
        @clear="onSearch"
      />
      <el-select v-model="query.product_type" placeholder="全部品类" clearable @change="onSearch">
        <el-option label="二手相机" value="camera" />
        <el-option label="全新胶卷" value="film" />
        <el-option label="相机配件" value="accessory" />
      </el-select>
      <el-select v-model="query.status" placeholder="全部状态" clearable @change="onSearch">
        <el-option label="在售" value="on_sale" />
        <el-option label="已下架" value="off_shelf" />
      </el-select>
      <el-button type="primary" @click="onSearch">查询</el-button>
      <el-button @click="onReset">重置</el-button>
      <el-button type="primary" plain class="admin-toolbar__add" @click="router.push('/admin/products/new')">
        新增商品
      </el-button>
    </div>

    <!-- 商品表格 -->
    <el-table v-loading="loading" :data="list" border stripe class="admin-table">
      <el-table-column prop="product_id" label="ID" width="64" />
      <el-table-column label="主图" width="96">
        <template #default="{ row }">
          <el-image
            v-if="row.main_image"
            :src="row.main_image"
            fit="cover"
            class="admin-thumb"
            :preview-src-list="[row.main_image]"
            preview-teleported
          />
          <span v-else class="admin-thumb--empty">无图</span>
        </template>
      </el-table-column>
      <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
      <el-table-column label="品类" width="92">
        <template #default="{ row }">{{ typeLabel(row.product_type) }}</template>
      </el-table-column>
      <el-table-column prop="brand" label="品牌" width="100" />
      <el-table-column label="价格" width="96" align="right">
        <template #default="{ row }">¥{{ row.price }}</template>
      </el-table-column>
      <el-table-column prop="stock" label="库存" width="72" align="center" />
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 'on_sale' ? 'success' : 'info'" effect="light">
            {{ row.status === 'on_sale' ? '在售' : '已下架' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="190" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="router.push(`/admin/products/${row.product_id}/edit`)">编辑</el-button>
          <el-button link :type="row.status === 'on_sale' ? 'warning' : 'success'" @click="onToggleStatus(row)">
            {{ row.status === 'on_sale' ? '下架' : '上架' }}
          </el-button>
          <el-button link type="danger" @click="onDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="admin-pagination">
      <el-pagination
        background
        layout="total, prev, pager, next"
        :total="total"
        :page-size="PAGE_SIZE"
        :current-page="page"
        @current-change="onPage"
      />
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { fetchAdminProducts, updateProductStatus, deleteProduct } from '../../api/admin.js';
import { productTypeMap } from '../../mock/dicts.js';

const PAGE_SIZE = 10;
const router = useRouter();

const query = reactive({ keyword: '', product_type: '', status: '' });
const list = ref([]);
const total = ref(0);
const page = ref(1);
const loading = ref(false);

function typeLabel(t) {
  return productTypeMap[t]?.label || t;
}

async function load() {
  loading.value = true;
  try {
    const data = await fetchAdminProducts({
      keyword: query.keyword || undefined,
      product_type: query.product_type || undefined,
      status: query.status || undefined,
      page: page.value,
      pageSize: PAGE_SIZE,
    });
    list.value = data.list;
    total.value = data.total;
  } catch {
    list.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

onMounted(load);

function onSearch() {
  page.value = 1;
  load();
}
function onReset() {
  query.keyword = '';
  query.product_type = '';
  query.status = '';
  page.value = 1;
  load();
}
function onPage(p) {
  page.value = p;
  load();
}

async function onToggleStatus(row) {
  const next = row.status === 'on_sale' ? 'off_shelf' : 'on_sale';
  const action = next === 'on_sale' ? '上架' : '下架';
  try {
    await ElMessageBox.confirm(
      `确定${action}「${row.title}」吗？${next === 'off_shelf' ? '下架后前台不再展示。' : ''}`,
      `${action}确认`,
      { type: 'warning', confirmButtonText: action, cancelButtonText: '取消' }
    );
  } catch {
    return; // 用户取消
  }
  try {
    await updateProductStatus(row.product_id, next);
    ElMessage.success(`已${action}`);
    load();
  } catch {
    /* 拦截器已提示 */
  }
}

async function onDelete(row) {
  try {
    await ElMessageBox.confirm(
      `删除后不可恢复，确定删除「${row.title}」吗？`,
      '删除确认',
      { type: 'error', confirmButtonText: '删除', cancelButtonText: '取消' }
    );
  } catch {
    return;
  }
  try {
    await deleteProduct(row.product_id);
    ElMessage.success('已删除');
    load();
  } catch {
    /* 拦截器已提示 */
  }
}
</script>

<style scoped>
.admin-toolbar {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  flex-wrap: wrap;
  margin-bottom: var(--sp-5);
}
.admin-toolbar__search {
  width: 260px;
}
.admin-toolbar__add {
  margin-left: auto;
}
.admin-thumb {
  width: 64px;
  height: 48px;
  border-radius: 4px;
  display: block;
}
.admin-thumb--empty {
  font-size: var(--fs-xs);
  color: var(--ink-faint);
}
.admin-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--sp-5);
}
</style>
