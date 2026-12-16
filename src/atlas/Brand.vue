<template>
  <span class="brand"
    ><svg width="38" height="36" viewBox="0 0 38 36" fill="none" aria-hidden="true">
      <path
        v-for="i in 4"
        :key="i"
        :transform="'translate(0 ' + (i - 1) * 5 + ')'"
        d="M2 1 L18 15 Q20 17 22 15 L36 1"
        stroke="currentColor"
        stroke-width="2.8"
      />
    </svg>
    USY</span
  >
</template>
<style scoped>
.brand {
  display: inline-flex;
  gap: 9px;
  align-items: center;
  letter-spacing: -0.065em;
  font: 900 28px/1 Arial;
  vertical-align: middle;
}
.brand svg {
  width: 32px;
}
</style>
