<script setup lang="ts">
import { shallowRef } from 'vue'
defineProps<{ chapter: number }>()
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const turn = shallowRef(0),
  pitch = shallowRef(0)
function look(e: PointerEvent) {
  if (reduce.matches || e.pointerType === 'touch') return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  turn.value = ((e.clientX - r.x) / r.width - 0.5) * 42
  pitch.value = ((e.clientY - r.y) / r.height - 0.5) * 25
}
</script>
<template>
  <div class="room" aria-hidden="true" @pointermove="look" @pointerleave="turn = pitch = 0">
    <div
      class="camera"
      :class="'c' + chapter"
      :style="{ '--turn': turn + 'deg', '--pitch': pitch + 'deg' }"
    >
      <div
        v-for="i in 31"
        :key="i"
        :class="{ lit: i % 7 === 2 }"
        :style="{
          '--i': i - 16,
          '--deck': Math.floor((i - 1) / 8),
          '--a': Math.sin(i * 0.26),
          '--b': Math.cos(i * 0.31),
        }"
      >
        <i /><i /><i />
      </div>
    </div>
  </div>
</template>
<style scoped>
.room {
  position: relative;
  display: grid;
  place-items: center;
  perspective: 1100px;
  height: 100%;
  isolation: isolate;
  --size: min(29vw, 41vh);
}
.room:before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(closest-side, #88afff42, transparent);
  filter: blur(10px);
}
.camera {
  width: var(--size);
  height: var(--size);
  position: relative;
  transform-style: preserve-3d;
  transform: rotateX(calc(58deg + var(--pitch))) rotateZ(calc(-38deg + var(--turn)));
  transition: transform 0.95s cubic-bezier(0.2, 0.78, 0.15, 1);
}
.camera > div {
  position: absolute;
  inset: 0;
  border-radius: 12%;
  border: 1px solid #abceff94;
  box-shadow:
    inset 0 0 15px #88acff3d,
    0 1px #334fbe;
  background: linear-gradient(
    calc(var(--i) * 6deg + 55deg),
    #627cff70,
    #1e36bb12 30%,
    #0e1d5926 70%,
    #afcdf5aa
  );
  transform: translateZ(calc(var(--size) * var(--i) * 0.032)) rotate(calc(var(--i) * 2.6deg));
  transition:
    transform 1.25s cubic-bezier(0.19, 0.8, 0.22, 1),
    border-radius 1s,
    background-color 0.7s;
  transition-delay: calc((var(--i) + 16) * 5ms);
}
.camera > div.lit {
  border: 2px solid var(--mint);
  box-shadow:
    inset 0 0 10px #6eeeff88,
    0 0 10px #bdf6ff4f;
}
.camera i {
  position: absolute;
  inset: 6%;
  border: 1px solid #e1fffd4d;
  border-radius: inherit;
}
.camera i + i {
  inset: 18%;
}
.camera i + i + i {
  inset: 30%;
  background: #809bfb26;
}
.c2 {
  transform: rotateX(calc(42deg + var(--pitch))) rotateZ(calc(15deg + var(--turn)));
}
.c2 > div {
  transform: translateZ(calc(var(--size) * var(--i) * 0.024)) scale(calc(1 - var(--i) * var(--i) * 0.0037));
  border-radius: 50%;
  background-color: #29baad20;
}
.c3 {
  transform: scale3d(0.8, 0.8, 0.8) rotateY(calc(55deg + var(--turn))) rotateX(calc(25deg + var(--pitch)))
    rotateZ(37deg);
}
.c3 > div {
  transform: translateZ(calc(var(--size) * var(--i) * 0.047)) translateY(calc(var(--a) * 24%))
    scaleY(calc(0.75 + var(--b) * 0.3));
  border-radius: 48% 48% 3% 3%;
  background-color: #8511ba23;
}
.c4 {
  transform: scale3d(0.69, 0.69, 0.69) rotateX(calc(50deg + var(--pitch)))
    rotateZ(calc(45deg + var(--turn)));
}
.c4 > div {
  transform: translateZ(
    calc(var(--size) * var(--i) * 0.022 + var(--size) * 0.32 * var(--deck) - var(--size) * 0.47)
  );
  border-radius: 3%;
  background-color: #2f78e022;
}
@media (max-width: 800px) {
  .room {
    --size: min(48vw, 26vh);
  }
}
</style>
