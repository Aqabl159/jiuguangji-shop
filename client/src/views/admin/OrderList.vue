<template>
  <div class="admin-page">
    <!-- 工具栏 -->
    <div class="admin-toolbar">
      <el-input
        v-model="query.keyword"
        placeholder="搜索订单号 / 用户名"
        clearable
        class="admin-toolbar__search"
        @keyup.enter="onSearch"
        @clear="onSearch"
      />
      <el-select v-model="query.status" placeholder="全部状态" clearable @change="onSearch">
        <el-option v-for="(info, value) in orderStatusMap" :key="value" :label="info.label" :value="value" />
      </el-select>
      <el-button type="primary" @click="onSearch">查询</el-button>
      <el-button @click="onReset">重置</el-button>
    </div>

    <!-- 订单表格 -->
    <el-table v-loading="loading" :data="list" border stripe class="admin-table">
      <el-table-column prop="order_no" label="订单号" width="215" />
      <el-table-column prop="username" label="下单用户" width="110" />
      <el-table-column label="商品摘要" min-width="240" show-overflow-tooltip>
        <template #default="{ row }">{{ row.items.map((i) => i.title).join(' / ') }}</template>
      </el-table-column>
      <el-table-column label="金额" width="100" align="right">
        <template #default="{ row }">¥{{ row.total_amount }}</template>
      </el-table-column>
      <el-table-column label="状态" width="92" align="center">
        <template #default="{ row }">
          <el-tag :type="statusTagType(row.status)" effect="light">
            {{ orderStatusMap[row.status]?.label || row.status }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="下单时间" width="170" />
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button v-if="row.status === 'paid'" link type="primary" @click="onShip(row)">发货</el-button>
          <el-button link @click="openDetail(row)">详情</el-button>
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

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="订单详情" width="640px">
      <template v-if="current">
        <p class="od-head">
          <span class="od-no">{{ current.order_no }}</span>
          <el-tag :type="statusTagType(current.status)" effect="light" size="small">
            {{ orderStatusMap[current.status]?.label }}
          </el-tag>
        </p>
        <el-table :data="current.items" border size="small" class="od-table">
          <el-table-column label="商品" min-width="240">
            <template #default="{ row }">{{ row.title }}</template>
          </el-table-column>
          <el-table-column label="单价" width="96" align="right">
            <template #default="{ row }">¥{{ row.price }}</template>
          </el-table-column>
          <el-table-column prop="quantity" label="数量" width="64" align="center" />
        </el-table>
        <p class="od-receiver">
          收货人：{{ current.receiver_name }} {{ current.receiver_phone }}<br />{{ current.receiver_address }}
        </p>
        <p class="od-amount">
          实付 ¥{{ current.total_amount }} · {{ current.created_at }} 下单
          <span v-if="current.paid_at"> · {{ current.paid_at }} 付款</span>
          <span v-if="current.shipped_at"> · {{ current.shipped_at }} 发货</span>
        </p>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { fetchAdminOrders, shipOrder } from '../../api/admin.js';
import { orderStatusMap } from '../../mock/dicts.js';

const PAGE_SIZE = 10;

const query = reactive({ keyword: '', status: '' });
const list = ref([]);
const total = ref(0);
const page = ref(1);
const loading = ref(false);

const detailVisible = ref(false);
const current = ref(null);

function statusTagType(status) {
  return {
    pending_pay: 'warning',
    paid: 'primary',
    shipped: 'info',
    completed: 'success',
    cancelled: 'danger',
  }[status] || 'info';
}

async function load() {
  loading.value = true;
  try {
    const data = await fetchAdminOrders({
      keyword: query.keyword || undefined,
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
  query.status = '';
  page.value = 1;
  load();
}
function onPage(p) {
  page.value = p;
  load();
}

async function onShip(row) {
  try {
    await ElMessageBox.confirm(`确认为订单 ${row.order_no} 发货吗？`, '发货确认', {
      type: 'warning',
      confirmButtonText: '发货',
      cancelButtonText: '取消',
    });
  } catch {
    return;
  }
  try {
    await shipOrder(row.order_id);
    ElMessage.success('已发货');
    load();
  } catch {
    // 拦截器已提示
  }
}

function openDetail(row) {
  current.value = row;
  detailVisible.value = true;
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
.admin-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--sp-5);
}
.od-head {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  margin-bottom: var(--sp-3);
}
.od-no {
  font-family: var(--font-mono);
  font-size: var(--fs-sm);
}
.od-table {
  margin-bottom: var(--sp-4);
}
.od-receiver {
  font-size: var(--fs-sm);
  color: var(--ink-soft);
  line-height: 1.8;
}
.od-amount {
  margin-top: var(--sp-3);
  font-size: var(--fs-sm);
  color: var(--ink);
}
</style>
