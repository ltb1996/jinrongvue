import MockJsVideo from '../assets/img/mockjs.mp4'
import jsVideo from '../assets/img/js.mp4'
import EchartsVideo from '../assets/img/echarts.mp4'
import AxiosVideo from '../assets/img/axiosVideo.mp4'
interface Product {
  id: number
  brand: string
  title: string
  description: string
  videourl: string
  studySrc: string
}

export const products: Product[] = [
  {
    id: 1,
    brand: '项目技术核心一',
    title: 'Vue3',
    videourl: 'https://learning.dcloud.net.cn/video/chapter_00.mp4',
    studySrc: 'https://cn.vuejs.org/',
    description:
      '父组件里只存一个数。先点「更改状态」，对照两处读数。再点组件 B 把它断开，回到父组件继续加一。为什么 B 停在旧值？',
  },
  {
    id: 2,
    brand: '项目技术核心二',
    title: 'JavaScript',
    videourl: jsVideo,
    studySrc: 'https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide',
    description:
      '两个回调都已经登记，为什么 B 先出现？逐步调度下方脚本，先预测 C 和 D 的顺序，再核对输出。',
  },
  {
    id: 3,
    brand: '项目技术核心三',
    title: 'Echarts',
    videourl: EchartsVideo,
    studySrc: 'https://echarts.apache.org/zh/index.html',
    description:
      '七个点分别代表一周的七条记录。选中一个点，对照星期和值。进入本课实验，改变单日数值，再把纵轴量程加倍。',
  },
  {
    id: 4,
    brand: '项目技术核心四',
    title: 'Mock.js',
    videourl: MockJsVideo,
    studySrc: 'https://github.com/nuysoft/Mock/wiki/Syntax-Specification',
    description:
      '用年龄字段测试一份表单。按模板生成三条记录，看看是否都落在指定范围内。再固定为 18，重新抽样。',
  },
  {
    id: 5,
    brand: '项目技术核心五',
    title: 'Axios',
    videourl: AxiosVideo,
    studySrc: 'https://axios-http.com/zh/docs/intro',
    description:
      '点击请求，观察它经过请求头、本地适配器和响应分支。再模拟一次 404，发送同一请求并修复重试。这里不会向银行发送信息。',
  },
]

export const knowledge = [
  {
    id: 1,
    title: '核心技术一',
    brand: 'vue框架',
    description:
      '选择Vue 3进行项目开发，主要因其显著的性能提升、更小的包体积和更好的TypeScript支持。此外，其响应式系统的重构使得应用运行更加高效。这些特点共同提升了开发体验和应用性能，是现代Web应用开发的理想选择。',
    price: '重要程度: ★★★★★',
    gender: 'basic',
  },
  {
    id: 2,
    title: '核心技术二',
    brand: 'JavaScript',
    description:
      '选择JavaScript进行项目开发，因其广泛的支持、丰富的生态和高度的灵活性。JS是Web开发的核心语言，能够实现前后端全栈开发，拥有庞大的社区和库支持，易于学习和上手，适合快速开发和迭代。',
    price: '重要程度: ★★★★★',
    gender: 'advanced',
  },
  {
    id: 3,
    title: '核心技术三',
    brand: 'Echarts',
    description:
      '选择ECharts进行项目开发，因其强大的图表渲染能力、丰富的可视化类型和高度的可定制性。ECharts支持多种图表组合，易于集成和使用，适用于复杂的数据显示需求，且文档详尽，社区活跃，是数据可视化项目的理想选择。',
    price: '重要程度: ★★★★★',
    gender: 'professional',
  },
  {
    id: 4,
    title: '核心技术四',
    brand: 'Mock.js',
    description:
      '选择Mock.js做项目，因其能够快速生成复杂的模拟数据，支持自定义模板，易于与现有项目集成。它提高了前端开发的灵活性和效率，特别是在后端API未就绪时，能有效推进开发进度。',
    price: '重要程度: ★★★',
    gender: 'professional',
  },
  {
    id: 5,
    title: '核心技术五',
    brand: 'Axios',
    description:
      '选择Axios做项目，因其支持跨平台请求，具备拦截器功能，易于处理请求和响应。它还支持取消请求、自动转换数据格式，与现代前端框架如Vue 3结合紧密，提升开发效率。',
    price: '重要程度: ★★★',
    gender: 'professional',
  },
]
export const catalog = [
  {
    id: 1,
    title: '实验一',
    brand: 'Vue基础实验',
    description:
      '本实验将带领你了解Vue 3的基础知识,包括组件创建、生命周期、数据绑定等核心概念。通过实践加深对Vue框架的理解。',
    price: '难度: ★★★',
  },
  {
    id: 2,
    title: '实验二',
    brand: 'JavaScript实验',
    description:
      '本实验将帮助你掌握JavaScript的核心概念,包括数据类型、函数、异步编程等重要知识点。通过编码练习提升JavaScript编程能力。',
    price: '难度: ★★★',
  },
  {
    id: 3,
    title: '实验三',
    brand: 'Echarts实验',
    description:
      '本实验将指导你使用ECharts创建各类图表,掌握数据可视化的基本技能。通过实例学习ECharts的配置和使用方法。',
    price: '难度: ★★★★',
  },
  {
    id: 4,
    title: '实验四',
    brand: 'Mock.js实验',
    description:
      '本实验将教你使用Mock.js模拟后端接口数据,学习如何在开发阶段独立完成前端功能。通过实践掌握数据模拟的技巧。',
    price: '难度: ★★',
  },
  {
    id: 5,
    title: '实验五',
    brand: 'Axios实验',
    description:
      '本实验将带你学习使用Axios发送HTTP请求,掌握前后端数据交互的方法。通过实例了解接口调用的完整流程。',
    price: '难度: ★★★',
  },
]
export const names = ['Vue 3', 'JavaScript', 'ECharts', 'Mock.js', 'Axios']
