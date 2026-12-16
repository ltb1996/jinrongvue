import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    redirect: '/login',
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/login.vue'),
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('../views/register.vue'),
  },
  {
    path: '/knowledge',
    name: 'knowledge',
    component: () => import('../views/knowledge.vue'),
  },
  {
    path: '/projectindex',
    name: 'projectindex',
    component: () => import('../views/projectindex.vue'),
  },
  {
    path: '/teachvue',
    redirect: '/teachvue/1',
  },
  {
    path: '/teachvue/:id',
    name: 'teachvue',
    component: () => import('../views/teachvue.vue'),
  },
  {
    path: '/basicoperate',
    name: 'basicoperate',
    component: () => import('../views/basicoperate.vue'),
    children: [
      {
        path: 'shoppage',
        name: 'shoppage',
        component: () => import('../views/basicoperate/shoppage.vue'),
      },
      {
        path: 'kaohe',
        name: 'kaohe',
        component: () => import('../views/basicoperate/kaohe.vue'),
      },
    ],
  },
  {
    path: '/lab/:id',
    name: 'lab',
    component: () => import('../views/lab.vue'),
  },
  {
    path: '/home',
    name: 'home',
    redirect: '/index',
    component: () => import('@/views/HomeView.vue'),
    children: [
      {
        path: '/index',
        name: 'index',
        component: () => import('@/views/index/index.vue'),
      },
    ],
  },
]
const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, saved) {
    return to.path === from.path ? false : (saved ?? { top: 0 })
  },
})

router.beforeEach((to) => {
  if (['lab', 'teachvue'].includes(String(to.name)) && !/^[1-5]$/.test(String(to.params.id)))
    return to.name === 'lab' ? '/basicoperate' : '/teachvue/1'
})
export default router
