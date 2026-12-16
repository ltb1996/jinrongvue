<script setup lang="ts">
import Gateway from "../atlas/Gateway.vue"
import { reactive, shallowRef, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";

interface LoginState {
  username: string;
  password: string;
  errorMessage: string;
}

const router = useRouter();

const state = reactive<LoginState>({
  username: "",
  password: "",
  errorMessage: "",
});

const login = () => {
  if (state.username === "admin" && state.password === "admin") {
    router.push("/projectindex");
  } else {
    state.errorMessage = "用户名或密码错误";
    ElMessage.error(state.errorMessage);
  }
};

const help=shallowRef(false)
</script>
<template><Gateway ><form class="login-form" @submit.prevent="login">
      <div class="form-group">
        <label for="username">用户名</label>
        <input type="text" id="username" autocomplete="off" v-model="state.username" required />
      </div>
      <div class="form-group">
        <label for="password">密码</label>
        <input
          type="password" autocomplete="new-password"
          id="password"
          v-model="state.password"
          required
        />
      </div>
      <button type="submit" class="cta">登录</button>
    </form><p role="alert" style="color:#ac2633">{{ state.errorMessage }}</p><div class="links"><RouterLink class="link" to="/register">用户注册</RouterLink><button type="button" :aria-expanded="help" @click="help=!help">忘记密码？</button></div><p v-if="help" class="sub">本地演示未接入账户找回。请联系授课教师，或使用访客入口。</p></Gateway></template>
