import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import {
  fetchCart,
  addToCart as apiAddToCart,
  updateCartQuantity as apiUpdateCartQuantity,
  removeCartItem as apiRemoveCartItem,
} from '../api/cart.js';

// 购物车状态：数据与后端同步（接口全部需要登录），
// 加入 / 改数量 / 删除后均重新拉取，保证库存与价格始终以服务端为准
export const useCartStore = defineStore('cart', () => {
  const items = ref([]);
  const loaded = ref(false);

  const totalCount = computed(() =>
    items.value.reduce((sum, it) => sum + it.quantity, 0)
  );

  const totalPrice = computed(() =>
    items.value.reduce((sum, it) => sum + it.price * it.quantity, 0)
  );

  async function load() {
    const data = await fetchCart();
    items.value = data.list;
    loaded.value = true;
  }

  async function add(productId, quantity = 1) {
    await apiAddToCart(productId, quantity);
    await load();
  }

  async function updateQuantity(productId, quantity) {
    await apiUpdateCartQuantity(productId, quantity);
    await load();
  }

  async function remove(productId) {
    await apiRemoveCartItem(productId);
    await load();
  }

  // 退出登录时清空本地状态
  function clear() {
    items.value = [];
    loaded.value = false;
  }

  return { items, loaded, totalCount, totalPrice, load, add, updateQuantity, remove, clear };
});
