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
    path: '/screen',
    name: 'screen',
    component: () => import('@/atlas/finance/Wall.vue'),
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
const titles: Record<string, string> = {
  login: '登录',
  register: '用户注册',
  projectindex: '项目介绍',
  knowledge: '核心技术',
  teachvue: '视频课程',
  basicoperate: '技术实操',
  shoppage: '实验目录',
  kaohe: '考核说明',
  lab: '实验工作台',
  index: '金融数据总览',
  screen: 'USY金融数据可视化平台',
}
router.afterEach((to, from, failure) => {
  if (failure) return
  let title = titles[String(to.name)] ?? '首页'
  if (to.name === 'index') {
    title = to.query.mode === 'audit' ? '数据核验' : '机械蜘蛛 · 金融数据分析'
  }
  document.title = to.name === 'screen' ? titles.screen : title + ' · USY 金融数据可视化'
  if (from.name && to.path !== from.path) {
    const previous = document.activeElement
    requestAnimationFrame(() => {
      // A new form control may already own focus before the first frame.
      if (router.currentRoute.value !== to) return
      if (document.activeElement !== document.body && document.activeElement !== previous) return
      const main = document.querySelector('main')
      if (main) {
        main.tabIndex = -1
        main.focus({ preventScroll: true })
      }
    })
  }
})
export default router
