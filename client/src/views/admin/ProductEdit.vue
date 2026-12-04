<template>
  <div class="admin-page admin-edit" v-loading="loading">
    <div class="admin-toolbar">
      <el-button @click="router.push('/admin/products')">← 返回列表</el-button>
      <h2 class="admin-edit__title">{{ isEdit ? '编辑商品' : '新增商品' }}</h2>
    </div>

    <el-form :model="form" label-width="110px" class="admin-form">
      <!-- 品类（编辑态锁定） -->
      <el-form-item label="商品品类" required>
        <el-radio-group v-model="form.product_type" :disabled="isEdit" @change="onTypeChange">
          <el-radio-button value="camera">二手相机</el-radio-button>
          <el-radio-button value="film">全新胶卷</el-radio-button>
          <el-radio-button value="accessory">相机配件</el-radio-button>
        </el-radio-group>
      </el-form-item>

      <!-- 通用字段 -->
      <el-form-item label="商品标题" required>
        <el-input v-model="form.title" maxlength="200" show-word-limit placeholder="如：尼康 FM2 机械胶片单反相机（99 新）" />
      </el-form-item>
      <el-form-item label="品牌" required>
        <el-input v-model="form.brand" maxlength="50" placeholder="如：尼康 / 柯达" />
      </el-form-item>
      <div class="admin-form__row">
        <el-form-item label="价格（元）" required>
          <el-input-number v-model="form.price" :min="0.01" :precision="2" :step="10" controls-position="right" />
        </el-form-item>
        <el-form-item label="库存" required>
          <el-input-number v-model="form.stock" :min="0" :step="1" controls-position="right" />
        </el-form-item>
      </div>
      <el-form-item label="上架状态">
        <el-switch v-model="form.status" active-value="on_sale" inactive-value="off_shelf" active-text="在售" inactive-text="下架" />
      </el-form-item>

      <!-- ======== 二手相机专属 ======== -->
      <template v-if="form.product_type === 'camera'">
        <div class="admin-form__row">
          <el-form-item label="相机型号" required>
            <el-input v-model="form.model" maxlength="100" placeholder="如：FM2" />
          </el-form-item>
          <el-form-item label="画幅规格" required>
            <el-select v-model="form.frame_format" placeholder="选择画幅">
              <el-option label="135 全画幅" value="135" />
              <el-option label="120 中画幅" value="120" />
              <el-option label="拍立得" value="instant" />
              <el-option label="其他" value="other" />
            </el-select>
          </el-form-item>
        </div>
        <div class="admin-form__row">
          <el-form-item label="快门数">
            <el-input-number v-model="form.shutter_count" :min="0" :step="1000" controls-position="right" placeholder="选填" />
          </el-form-item>
          <el-form-item label="快门状态" required>
            <el-select v-model="form.shutter_status">
              <el-option label="正常" value="normal" />
              <el-option label="偏慢" value="slow" />
              <el-option label="异常" value="abnormal" />
            </el-select>
          </el-form-item>
        </div>
        <div class="admin-form__row">
          <el-form-item label="器材来源" required>
            <el-select v-model="form.source">
              <el-option label="个人闲置" value="personal" />
              <el-option label="商家验货" value="merchant_checked" />
            </el-select>
          </el-form-item>
          <el-form-item label="成色等级" required>
            <el-select v-model="form.condition_grade_code" placeholder="选择成色等级">
              <el-option v-for="g in grades" :key="g.grade_code" :label="g.grade_name" :value="g.grade_code" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item label="检测总结">
          <el-input v-model="form.detect_summary" type="textarea" :rows="3" maxlength="500" placeholder="检测总结短文本（选填）" />
        </el-form-item>

        <!-- 逐项检测清单 -->
        <el-form-item label="检测清单" required>
          <el-table :data="form.inspection_items" border size="small" class="admin-inspect">
            <el-table-column prop="item_name" label="检测项" width="110" />
            <el-table-column label="检测结果" width="150">
              <template #default="{ row }">
                <el-select v-model="row.result" size="small">
                  <el-option label="正常" value="normal" />
                  <el-option label="异常" value="abnormal" />
                  <el-option label="未检" value="untested" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="备注">
              <template #default="{ row }">
                <el-input v-model="row.note" size="small" maxlength="255" placeholder="选填，如：低速档偏慢" />
              </template>
            </el-table-column>
          </el-table>
        </el-form-item>
      </template>

      <!-- ======== 全新胶卷专属 ======== -->
      <template v-else-if="form.product_type === 'film'">
        <div class="admin-form__row">
          <el-form-item label="感光度" required>
            <el-select v-model="form.iso" placeholder="选择感光度">
              <el-option v-for="iso in [100, 200, 400, 800, 1600]" :key="iso" :label="`ISO ${iso}`" :value="iso" />
            </el-select>
          </el-form-item>
          <el-form-item label="画幅规格" required>
            <el-select v-model="form.frame_format" placeholder="选择画幅">
              <el-option label="135" value="135" />
              <el-option label="120" value="120" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item label="有效期至" required>
          <el-date-picker
            v-model="form.expiry_date"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择有效期"
            class="admin-form__date"
          />
        </el-form-item>
        <el-form-item label="储存条件" required>
          <el-input v-model="form.storage_note" maxlength="255" placeholder="如：冷藏保存，拍摄前提前 1 小时回温" />
        </el-form-item>
      </template>

      <!-- ======== 相机配件专属 ======== -->
      <template v-else>
        <div class="admin-form__row">
          <el-form-item label="配件类型" required>
            <el-input v-model="form.accessory_type" maxlength="50" placeholder="如：镜头 / 闪光灯 / 滤镜 / 肩带" />
          </el-form-item>
          <el-form-item label="新旧状态" required>
            <el-radio-group v-model="form.is_new">
              <el-radio :value="1">全新</el-radio>
              <el-radio :value="0">二手</el-radio>
            </el-radio-group>
          </el-form-item>
        </div>
        <el-form-item label="适配机型">
          <el-input v-model="form.compatible_model" maxlength="200" placeholder="如：佳能 FD 卡口系列（AE-1 / FTb 等）" />
        </el-form-item>
        <el-form-item v-if="form.is_new === 0" label="成色等级" required>
          <el-select v-model="form.condition_grade_code" placeholder="二手配件需选择成色等级">
            <el-option v-for="g in grades" :key="g.grade_code" :label="g.grade_name" :value="g.grade_code" />
          </el-select>
        </el-form-item>
      </template>

      <!-- 商品图片 -->
      <el-form-item label="商品图片">
        <el-upload
          :action="uploadAction"
          :headers="uploadHeaders"
          list-type="picture-card"
          :file-list="fileList"
          :on-success="onUploadSuccess"
          :on-remove="onUploadRemove"
          :before-upload="beforeUpload"
          accept="image/jpeg,image/png,image/webp"
          multiple
        >
          <el-icon><Plus /></el-icon>
        </el-upload>
        <p class="admin-form__hint">第一张为主图；支持 jpg / png / webp，单张 ≤5MB。点击缩略图可预览。</p>
      </el-form-item>

      <!-- 提交 -->
      <el-form-item>
        <el-button type="primary" :loading="submitting" @click="onSubmit">
          {{ isEdit ? '保存修改' : '创建商品' }}
        </el-button>
        <el-button @click="router.push('/admin/products')">取消</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { fetchAdminProduct, createProduct, updateProduct, uploadAction } from '../../api/admin.js';
import { fetchConditionGrades } from '../../api/category.js';
import { useUserStore } from '../../stores/user.js';

const INSPECTION_ITEMS = ['快门', '测光', '取景器', '对焦', '漏光', '外观'];

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const isEdit = computed(() => route.name === 'admin-product-edit');
const productId = computed(() => Number(route.params.id) || null);

const loading = ref(false);
const submitting = ref(false);
const grades = ref([]);

function defaultItems() {
  return INSPECTION_ITEMS.map((name) => ({ item_name: name, result: 'untested', note: '' }));
}

const form = reactive({
  product_type: 'camera',
  title: '', brand: '', price: null, stock: 0, status: 'on_sale',
  // camera
  model: '', frame_format: '135', shutter_count: null, shutter_status: 'normal',
  source: 'personal', condition_grade_code: '', detect_summary: '',
  inspection_items: defaultItems(),
  // film
  iso: 400, expiry_date: '', storage_note: '',
  // accessory
  accessory_type: '', compatible_model: '', is_new: 1,
  // images
  images: [],
});

// 切换品类时重置垂直字段
function onTypeChange() {
  form.model = '';
  form.frame_format = '135';
  form.shutter_count = null;
  form.shutter_status = 'normal';
  form.source = 'personal';
  form.condition_grade_code = '';
  form.detect_summary = '';
  form.inspection_items = defaultItems();
  form.iso = 400;
  form.expiry_date = '';
  form.storage_note = '';
  form.accessory_type = '';
  form.compatible_model = '';
  form.is_new = 1;
}

onMounted(async () => {
  try {
    const data = await fetchConditionGrades();
    grades.value = data.list;
  } catch {
    /* 拦截器已提示 */
  }
  if (isEdit.value) {
    loading.value = true;
    try {
      const data = await fetchAdminProduct(productId.value);
      Object.assign(form, {
        product_type: data.product_type,
        title: data.title,
        brand: data.brand,
        price: data.price,
        stock: data.stock,
        status: data.status,
        model: data.model ?? '',
        frame_format: data.frame_format ?? '135',
        shutter_count: data.shutter_count,
        shutter_status: data.shutter_status ?? 'normal',
        source: data.source ?? 'personal',
        condition_grade_code: data.condition_grade_code ?? '',
        detect_summary: data.detect_summary ?? '',
        iso: data.iso ?? 400,
        expiry_date: data.expiry_date ?? '',
        storage_note: data.storage_note ?? '',
        accessory_type: data.accessory_type ?? '',
        compatible_model: data.compatible_model ?? '',
        is_new: data.is_new ?? 1,
        images: [...(data.images || [])],
        inspection_items: defaultItems().map((d) => {
          const found = (data.inspection_items || []).find((i) => i.item_name === d.item_name);
          return found ? { item_name: found.item_name, result: found.result, note: found.note || '' } : d;
        }),
      });
    } catch {
      /* 拦截器已提示，留空表单 */
    } finally {
      loading.value = false;
    }
  }
});

// ---- 图片上传 ----
const uploadHeaders = computed(() => ({ Authorization: `Bearer ${userStore.token}` }));
const fileList = computed(() => form.images.map((url, i) => ({ name: `图${i + 1}`, url })));

function beforeUpload(file) {
  const okType = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
  if (!okType) {
    ElMessage.warning('仅支持 jpg / png / webp 格式');
    return false;
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning('单张图片不能超过 5MB');
    return false;
  }
  return true;
}
function onUploadSuccess(res) {
  if (res?.url) {
    form.images.push(res.url);
    ElMessage.success('图片上传成功');
  }
}
function onUploadRemove(file) {
  const url = file.response?.url || file.url;
  const i = form.images.indexOf(url);
  if (i >= 0) form.images.splice(i, 1);
}

// ---- 提交 ----
function preValidate() {
  if (!form.title.trim()) return '请填写商品标题';
  if (!form.brand.trim()) return '请填写品牌';
  if (form.price === null || form.price <= 0) return '价格需为大于 0 的数字';
  if (form.stock < 0) return '库存不能为负数';
  if (form.product_type === 'camera') {
    if (!form.model.trim()) return '请填写相机型号';
    if (!form.condition_grade_code) return '请选择成色等级';
  } else if (form.product_type === 'film') {
    if (!form.expiry_date) return '请选择有效期';
    if (!form.storage_note.trim()) return '请填写储存条件';
  } else if (!form.accessory_type.trim()) {
    return '请填写配件类型';
  } else if (form.is_new === 0 && !form.condition_grade_code) {
    return '二手配件需选择成色等级';
  }
  return '';
}

function buildPayload() {
  const p = {
    product_type: form.product_type,
    title: form.title.trim(),
    brand: form.brand.trim(),
    price: form.price,
    stock: form.stock,
    status: form.status,
    images: [...form.images],
  };
  if (form.product_type === 'camera') {
    Object.assign(p, {
      model: form.model.trim(),
      frame_format: form.frame_format,
      shutter_count: form.shutter_count === null || form.shutter_count === '' ? null : form.shutter_count,
      shutter_status: form.shutter_status,
      source: form.source,
      condition_grade_code: form.condition_grade_code,
      detect_summary: form.detect_summary.trim(),
      inspection_items: form.inspection_items.map((i) => ({
        item_name: i.item_name,
        result: i.result,
        note: String(i.note || '').trim(),
      })),
    });
  } else if (form.product_type === 'film') {
    Object.assign(p, {
      iso: form.iso,
      frame_format: form.frame_format,
      expiry_date: form.expiry_date,
      storage_note: form.storage_note.trim(),
    });
  } else {
    Object.assign(p, {
      accessory_type: form.accessory_type.trim(),
      compatible_model: form.compatible_model.trim(),
      is_new: form.is_new,
      condition_grade_code: form.is_new === 0 ? form.condition_grade_code : null,
    });
  }
  return p;
}

async function onSubmit() {
  const err = preValidate();
  if (err) {
    ElMessage.warning(err);
    return;
  }
  if (submitting.value) return;
  submitting.value = true;
  try {
    if (isEdit.value) {
      await updateProduct(productId.value, buildPayload());
      ElMessage.success('商品已更新');
    } else {
      await createProduct(buildPayload());
      ElMessage.success('商品已创建');
    }
    router.push('/admin/products');
  } catch {
    // 失败提示由 axios 拦截器统一弹出
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.admin-toolbar {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  margin-bottom: var(--sp-5);
}
.admin-edit__title {
  font-size: var(--fs-lg);
  letter-spacing: 0.06em;
}
.admin-form {
  max-width: 860px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  padding: var(--sp-6);
}
.admin-form__row {
  display: flex;
  gap: var(--sp-6);
}
.admin-form__row .el-form-item {
  flex: 1;
}
.admin-form__hint {
  width: 100%;
  font-size: var(--fs-xs);
  color: var(--ink-faint);
  margin-top: var(--sp-2);
}
.admin-form__date {
  width: 220px;
}
.admin-inspect {
  width: 100%;
}
</style>
