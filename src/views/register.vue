<script setup lang="ts">
import Gateway from "../atlas/Gateway.vue"
import { reactive, shallowRef, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";

interface LoginState {
  username: string;
  passwordone: string;
  passwordtwo: string;
  errorMessage: string;
  correctMessage: string;
}

const router = useRouter();

const state = reactive<LoginState>({
  username: "",
  passwordone: "",
  passwordtwo: "",
  errorMessage: "",
  correctMessage: "",
});

const registerToLogin = () => {
  if (state.username === "admin" && state.passwordone === "admin" && state.passwordtwo === "admin") {
    // alert("注册成功");
    state.correctMessage = "注册成功";
    ElMessage.success(state.correctMessage);
    timer = window.setTimeout(() => {
      router.push("/login");
    }, 800);
  } else {
    state.errorMessage = "用户名或密码输入错误";
    ElMessage.error(state.errorMessage);
  }
};
let timer: number | undefined
onUnmounted(()=>window.clearTimeout(timer))
</script>
<template><Gateway register><form class="login-form" @submit.prevent="registerToLogin">
      <div class="form-group">
        <label for="username">用户名</label>
        <input type="text" id="username" autocomplete="off" v-model="state.username" placeholder="请输入用户名" required />
      </div>
      <div class="form-group">
        <label for="password">密码</label>
        <input
          type="password" autocomplete="new-password"
          id="password"
          placeholder="仅用演示密码"
          v-model="state.passwordone"
          required
        />
      </div>
      <div class="form-group">
        <label for="confirm">确认密码</label>
        <input
          type="password" autocomplete="new-password"
          id="confirm"
          placeholder="请再次输入上面的密码"
          v-model="state.passwordtwo"
          required
        />
      </div>
      <button type="submit" class="cta">注册</button>
    </form><p role="alert" style="color:#ac2633">{{ state.errorMessage }}</p><div class="links"><RouterLink to="/login" class="link">返回登录</RouterLink></div></Gateway></template>
