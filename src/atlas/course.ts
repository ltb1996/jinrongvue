import vuell from '../assets/img/vuell.png'
import javascriptpng from '../assets/img/jsjsjs.jpg'
import Echartswhite from '../assets/img/Echartswhite.png'
import Mockpng from '../assets/img/mockjs.jpg'
import Axiosjpg from '../assets/img/axiosjpg.jpg'
import MockJsVideo from '../assets/img/mockjs.mp4'
import jsVideo from '../assets/img/js.mp4'
import EchartsVideo from '../assets/img/echarts.mp4'
import AxiosVideo from '../assets/img/axiosVideo.mp4'
interface Product {
  id: number
  src: string
  brand: string
  title: string
  description: string
  videourl: string
  studySrc: string
}

export const products: Product[] = [
  {
    id: 1,
    src: vuell,
    brand: '项目技术核心一',
    title: 'Vue3',
    videourl: 'https://learning.dcloud.net.cn/video/chapter_00.mp4',
    studySrc: 'https://cn.vuejs.org/',
    description:
      'Vue3框架是本项目的核心中的核心，Vue 3 是 Vue.js 框架的最新主要版本，它在多个方面进行了改进和优化，使其成为现代前端开发中一个非常有吸引力的选择。以下是选择 Vue 3 进行项目开发的一些主要原因：1. 性能提升,更快的初始加载时间：通过优化编译器和运行时，Vue 3 减少了应用的初始加载时间和整体体积。更好的响应性：Vue 3 使用了新的响应式系统（基于 ES6 的 Proxy 对象），这使得状态管理更加高效，同时也减少了不必要的渲染.',
  },
  {
    id: 2,
    src: javascriptpng,
    brand: '项目技术核心二',
    title: 'JavaSript',
    videourl: jsVideo,
    studySrc: 'https://www.javascriptcn.com/',
    description:
      '本项目另一个技术核心是JavaScript，JavaScript是唯一一种所有现代网页浏览器都原生支持的编程语言，这意味着使用JavaScript可以确保跨平台的兼容性，无需安装额外的插件或软件，JavaScript特别擅长处理异步操作，如网络请求、文件读写等，这使得它非常适合用于构建响应迅速、高效的应用程序。JavaScript特别擅长处理异步操作，如网络请求、文件读写等，这使得它非常适合用于构建响应迅速、高效的应用程序。具有非常良好的可扩展性和灵活性。',
  },
  {
    id: 3,
    src: Echartswhite,
    brand: '项目技术核心三',
    title: 'Echarts',
    videourl: EchartsVideo,
    studySrc: 'https://echarts.apache.org/zh/index.html',
    description:
      'Echarts是本项目的最核心组件库，Echarts具有强大的图表类型支持，支持多种图表类型，包括但不限于折线图、柱状图、饼图、散点图、热力图、地图等。这使得它非常适合处理各种复杂的数据可视化需求。ECharts 还提供了非常丰富的配置选项，允许开发者对图表的各个方面进行细致的调整，如颜色、标签、提示框、动画效果等。这种高度的灵活性使得开发者可以根据具体需求定制出美观且功能强大的图表。',
  },
  {
    id: 4,
    src: Mockpng,
    brand: '项目技术核心四',
    title: 'Mock.js',
    videourl: MockJsVideo,
    studySrc: 'http://mockjs.com/',
    description:
      '选择Mock.js为Vue 3项目提供模拟数据服务，主要基于其强大的易用性和灵活性。Mock.js能够快速生成符合特定规则的模拟数据，支持复杂的JSON结构，极大地方便了前端开发者在缺少后端接口时的界面和逻辑开发。它的轻量级特性确保了不会对项目造成额外的性能负担。此外，Mock.js与Vue 3兼容良好，可以通过简单的配置集成到项目中，如利用Vue CLI插件或直接在代码中引入。活跃的社区和详细的文档也意味着开发者可以轻松获得支持和资源，解决使用过程中遇到的问题',
  },
  {
    id: 5,
    src: Axiosjpg,
    brand: '项目技术核心五',
    title: 'Axios',
    videourl: AxiosVideo,
    studySrc: 'https://www.axios-http.cn/',
    description:
      '选择Axios作为Vue 3项目的HTTP客户端，主要是因为其跨平台的兼容性、易于使用以及强大的功能。Axios是一个基于Promise的HTTP库，可以在浏览器和node.js环境中运行，非常适合现代Web应用的开发需求。它支持请求和响应的拦截，便于处理如添加认证头、错误统一处理等常见任务。Axios还提供了取消请求的功能，对于改善用户体验和优化网络请求管理非常有用。此外，结合Vue 3的 Composition API，可以更加直观地管理异步操作和状态，提升开发效率。总之，Axios以其优秀的特性和良好的社区支持，成为了Vue 3项目中进行数据交互的首选工具。',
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
    src: vuell,
    gender: 'basic',
  },
  {
    id: 2,
    title: '核心技术二',
    brand: 'JavaScript',
    description:
      '选择JavaScript进行项目开发，因其广泛的支持、丰富的生态和高度的灵活性。JS是Web开发的核心语言，能够实现前后端全栈开发，拥有庞大的社区和库支持，易于学习和上手，适合快速开发和迭代。',
    price: '重要程度: ★★★★★',
    src: javascriptpng,
    gender: 'advanced',
  },
  {
    id: 3,
    title: '核心技术三',
    brand: 'Echarts',
    description:
      '选择ECharts进行项目开发，因其强大的图表渲染能力、丰富的可视化类型和高度的可定制性。ECharts支持多种图表组合，易于集成和使用，适用于复杂的数据显示需求，且文档详尽，社区活跃，是数据可视化项目的理想选择。',
    price: '重要程度: ★★★★★',
    src: Echartswhite,
    gender: 'professional',
  },
  {
    id: 4,
    title: '核心技术四',
    brand: 'Mock.js',
    description:
      '选择Mock.js做项目，因其能够快速生成复杂的模拟数据，支持自定义模板，易于与现有项目集成。它提高了前端开发的灵活性和效率，特别是在后端API未就绪时，能有效推进开发进度。',
    price: '重要程度: ★★★',
    src: Mockpng,
    gender: 'professional',
  },
  {
    id: 5,
    title: '核心技术五',
    brand: 'Axios',
    description:
      '选择Axios做项目，因其支持跨平台请求，具备拦截器功能，易于处理请求和响应。它还支持取消请求、自动转换数据格式，与现代前端框架如Vue 3结合紧密，提升开发效率。',
    price: '重要程度: ★★★',
    src: Axiosjpg,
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
    src: vuell,
  },
  {
    id: 2,
    title: '实验二',
    brand: 'JavaScript实验',
    description:
      '本实验将帮助你掌握JavaScript的核心概念,包括数据类型、函数、异步编程等重要知识点。通过编码练习提升JavaScript编程能力。',
    price: '难度: ★★★',
    src: javascriptpng,
  },
  {
    id: 3,
    title: '实验三',
    brand: 'Echarts实验',
    description:
      '本实验将指导你使用ECharts创建各类图表,掌握数据可视化的基本技能。通过实例学习ECharts的配置和使用方法。',
    price: '难度: ★★★★',
    src: Echartswhite,
  },
  {
    id: 4,
    title: '实验四',
    brand: 'Mock.js实验',
    description:
      '本实验将教你使用Mock.js模拟后端接口数据,学习如何在开发阶段独立完成前端功能。通过实践掌握数据模拟的技巧。',
    price: '难度: ★★',
    src: Mockpng,
  },
  {
    id: 5,
    title: '实验五',
    brand: 'Axios实验',
    description:
      '本实验将带你学习使用Axios发送HTTP请求,掌握前后端数据交互的方法。通过实例了解接口调用的完整流程。',
    price: '难度: ★★★',
    src: Axiosjpg,
  },
]
export const names = ['Vue 3', 'JavaScript', 'ECharts', 'Mock.js', 'Axios']
