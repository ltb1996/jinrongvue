<template>
  <img class="brand" src="@/assets/img/logo11.png" alt="三亚学院商学院" width="380" height="120" />
</template>
<style scoped>
.brand {
  display: block;
  width: auto;
  height: clamp(30px, 4.4svh, 44px);
  object-fit: contain;
  flex-shrink: 0;
}
@media (max-width: 740px) {
  .brand {
    height: 30px;
  }
}
</style>
