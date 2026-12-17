<script setup lang="ts">
import { provide, ref } from 'vue'
import Prelude from './atlas/space/Prelude.vue'
import { setupShow } from './atlas/exhibition'
const { home, round, running } = setupShow()
const entry = new URL(location.hash.slice(1) || '/', location.origin)
const opening = ref(entry.pathname !== '/screen' && entry.searchParams.get('show') !== '1')
provide('replayOpening', () => (opening.value = true))
</script>
<template>
  <Prelude v-if="opening" @skip="opening = false" />
  <div v-else-if="home" class="exhibit" :data-demo="running" :key="round">
    <RouterView />
  </div>
  <RouterView v-else />
</template>
<style>
.exhibit {
  animation: exhibitEnter 0.55s ease-out;
}
@keyframes exhibitEnter {
  from {
    opacity: 0.35;
  }
}
.exhibit .mast {
  background: #090d11;
  min-height: clamp(48px, 7svh, 130px);
  font-size: clamp(14px, 1.15vw, 40px);
  padding-inline: 3.2vw;
  color: #e8f1f3;
}
.exhibit .mast .brand {
  font-size: clamp(22px, 2vw, 68px);
}
.exhibit .mast .brand svg {
  width: 1.15em;
  height: 1.1em;
}
.exhibit .wall .clock {
  font-size: 0.94em;
}
.exhibit .wall .showTools {
  font-size: inherit;
}
.exhibit .wall .actions a {
  display: none;
}
@media (min-width: 931px) {
  .exhibit .academy .wrap {
    max-width: none;
    padding-inline: 4vw;
  }
  .exhibit .academy .wrap:has(.page) {
    padding-block: 1.4svh;
  }
  .exhibit .academy:has(.page) footer {
    display: none;
  }
  .exhibit .academy .wrap:has(.page) nav {
    margin-bottom: 1.35vh;
  }
  .exhibit .page .part {
    min-height: 72svh;
  }
  .exhibit .page .part article {
    gap: 1.5svh;
  }
  .exhibit .page .part .explain {
    font-size: clamp(15px, 1.26vw, 50px);
  }
  .exhibit .page .part .plot {
    --plot-size: 16svh;
  }
  .exhibit .page .workspace {
    --plot-size: 26svh;
    min-height: 56svh;
  }
  .exhibit .page .workspace .editor {
    height: 49svh;
  }
  .exhibit .page .workspace .editor :is(pre, textarea) {
    font-size: clamp(14px, 1.16vw, 44px);
  }
  .exhibit .page .workspace .result .preview pre {
    font-size: clamp(18px, 1.75vw, 64px);
    color: #abf6db;
  }
  .exhibit .workspace.js .result h3 {
    font-size: 1.35em;
  }
  .exhibit .workspace.js .result .preview {
    margin-top: 3svh;
    padding-top: 2svh;
  }
  .exhibit .workspace.js .editor :is(pre, textarea) {
    font-size: 1.26vw;
    line-height: 1.85;
  }
  .exhibit .workspace.js .script {
    border: 1px solid #203039;
  }
  .exhibit .academy .wrap:has(.map) {
    padding-block: 4svh 1.5svh;
  }
  .exhibit .page .workspace .result {
    padding: 1.45vw;
  }
  .exhibit .finance-site .board.overview {
    --top: clamp(48px, 7svh, 130px);
    max-width: none;
  }
  .exhibit
    .academy
    :is(
      .intro,
      .number,
      .more,
      .chapters button,
      .chapters b,
      .cta,
      .rim,
      .link,
      .toolbar,
      .topics button,
      .range,
      output,
      .row,
      .prompt,
      .sub,
      .result,
      .wrap nav,
      .script header
    ) {
    font-size: clamp(14px, 1.09vw, 38px);
  }
  .exhibit .page .part .toolbar {
    gap: 1vw;
  }
  .exhibit .page .workspace .result .preview {
    max-height: 34svh;
  }
  .exhibit .page .workspace .result .chartResult {
    max-height: none;
  }
  .exhibit .academy .wrap h1.lead {
    font-size: 4.1vw;
  }
  .exhibit .academy .wrap:has(.page) h1,
  .exhibit .page h2 {
    font-size: 1.86vw;
  }
  .exhibit .academy .wrap:has(.page) > nav button {
    padding: 0.9vh 0;
  }
  .exhibit .page .part .topics {
    gap: 0.7vw;
    margin: 0;
    border: none;
  }
  .exhibit .page .part .topics button {
    padding: 0.4em 0.9em;
  }
  .exhibit .page .part .topics button[aria-pressed='true'] {
    background: #a1e6d5;
    color: #102023;
  }
  .exhibit .page .part .topics button:hover {
    box-shadow: 0 0 0 1px #8bdecd;
  }
  .exhibit .page .workspace.js .result .preview pre {
    font-size: 2vw;
    line-height: 2;
  }
  .exhibit .page .workspace.js .result .preview {
    background: linear-gradient(90deg, #123c3730, transparent);
    border-left: 3px solid var(--blue);
    padding: 1vw;
  }
  .exhibit .page .workspace.js .result .preview pre::first-line {
    font-weight: 650;
    color: #d0ffef;
  }
  .exhibit .academy .wrap:has(.map) .grid {
    margin-top: 3svh;
  }
  .exhibit .academy .stage h1 {
    font-size: min(5.34vw, 9svh);
  }
}
@media (min-width: 931px) and (max-height: 710px) {
  .exhibit .page .part article {
    gap: 6px;
  }
  .exhibit .page .part .plot {
    --plot-size: 94px;
  }
  .exhibit .academy .page .part .actions button {
    min-height: 34px;
    padding: 5px 12px;
  }
  .exhibit .page .workspace {
    --plot-size: 22svh;
  }
  .exhibit .page .workspace .editor {
    height: 48svh;
  }
}
@media (max-width: 740px) {
  .exhibit .mast {
    min-height: 78px;
  }
}
@media (max-width: 740px) and (max-height: 790px) {
  .exhibit .mast {
    min-height: 46px;
  }
}
</style>
