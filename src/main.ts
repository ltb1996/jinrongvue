import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './atlas/atlas.css'
import { passages } from './atlas/passage'
passages(router)

createApp(App).use(createPinia()).use(router).mount('#app')
