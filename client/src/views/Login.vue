<template>
  <div class="container login">
    <div class="auth-card perforated-card">
      <p class="stamp login__stamp">旧光集</p>
      <h1 class="auth-title">会员登录</h1>
      <p class="auth-sub">欢迎回到暗房，旧相机正在等你</p>

      <form novalidate @submit.prevent="onSubmit">
        <div class="field">
          <label for="login-username">用户名</label>
          <input
            id="login-username"
            v-model.trim="form.username"
            type="text"
            class="input"
            autocomplete="username"
            placeholder="请输入用户名"
            :aria-invalid="!!errors.username"
            @blur="validateUsername"
          />
          <p v-if="errors.username" class="field-error" role="alert">{{ errors.username }}</p>
        </div>
        <div class="field">
          <label for="login-password">密码</label>
          <input
            id="login-password"
            v-model="form.password"
            type="password"
            class="input"
            autocomplete="current-password"
            placeholder="请输入密码"
            :aria-invalid="!!errors.password"
            @blur="validatePassword"
          />
          <p v-if="errors.password" class="field-error" role="alert">{{ errors.password }}</p>
        </div>
        <button type="submit" class="btn btn-primary login__submit" :disabled="submitting">
            {{ submitting ? '登录中…' : '登录' }}
          </button>
      </form>

      <p class="auth-link">还没有账号？<router-link to="/register">立即注册</router-link></p>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { login } from '../api/auth.js';
import { useUserStore } from '../stores/user.js';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

// 已登录用户访问登录页直接回首页
onMounted(() => {
  if (userStore.token) router.replace('/');
});

const form = reactive({ username: '', password: '' });
const errors = reactive({ username: '', password: '' });
const submitting = ref(false);

function validateUsername() {
  errors.username = form.username ? '' : '请输入用户名';
}
function validatePassword() {
  errors.password = form.password ? '' : '请输入密码';
}

async function onSubmit() {
  validateUsername();
  validatePassword();
  if (errors.username || errors.password || submitting.value) return;
  submitting.value = true;
  try {
    const { token, user } = await login({ username: form.username, password: form.password });
    userStore.setLogin(token, user);
    ElMessage.success('登录成功，欢迎回来');
    // 支持 ?redirect= 回跳（仅允许站内路径，防止开放重定向）
    const redirect = route.query.redirect;
    router.replace(
      typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/'
    );
  } catch {
    // 失败提示已由 axios 响应拦截器统一弹出
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.login {
  display: flex;
  justify-content: center;
}
.login__stamp {
  display: block;
  width: fit-content;
  margin: 0 auto var(--sp-3);
}
.login__submit {
  width: 100%;
  margin-top: var(--sp-2);
}
</style>
