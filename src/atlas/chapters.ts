import jiagou from '../assets/img/jiagou.png'
import vuenvvm from '../assets/img/vuenvvm.jpg'
import vueshujvbeijing from '../assets/img/vueshujvbeijing.webp'
import vuexiangmujianjie from '../assets/img/vuexiangmujianjie.webp'
export const getDescription = (index: string) => {
  switch (index) {
    case '1':
      return {
        text: `(1) 本项目是一个基于 Vue.js 的前端技术虚拟教学与实验平台，采用 Vue 3 + TypeScript 作为核心开发框架。
        (2) 项目整体采用模块化设计，包含项目介绍、核心技术、技术实操和项目成果四大模块。
        (3) 在技术栈选择上，使用 Vite 作为构建工具以提供极速的开发体验，采用 Element Plus 组件库构建现代化的用户界面，引入 ECharts 实现专业的数据可视化展示。
        (4) 通过 Mock.js 模拟后端接口数据，并使用 Axios 处理 HTTP 请求。
        (5) 项目支持 Excel 数据导入功能，实现了数据的动态更新和实时展示。
        (6) 通过响应式设计确保了在不同设备上的良好显示效果。整体架构清晰，代码组织规范，具有良好的可维护性和扩展性。`,
        showImage: true,
        image: vuexiangmujianjie,
      }
    case '2':
      return {
        text: `(1) 本项目旨在为金融数据分析提供一个直观、高效的可视化平台。
      (2) 主要目标包括：1. 数据可视化：通过多样化的图表形式，将复杂的金融数据转化为直观的可视化展示，帮助用户快速理解和分析数据趋势；2. 技术教学：通过实验模块，帮助开发者深入理解 Vue 3、ECharts、Mock.js 等现代前端技术的应用；3. 实时监控：支持数据的实时更新和动态展示，满足金融数据实时监控的需求；4. 交互体验：提供良好的用户交互体验，包括数据筛选、图表联动、数据导入等功能；5. 技术创新：展示现代前端技术在金融领域的创新应用，为类似项目提供参考实现。
      (3) 通过这些目标的实现，本项目致力于提升金融数据分析的效率和准确性。`,
        showImage: true,
        image: vuenvvm,
      }
    case '3':
      return {
        text: `(1) 在当前金融科技快速发展的背景下，数据可视化在金融领域扮演着越来越重要的角色。
      (2) 传统的数据展示方式往往存在数据量大、更新慢、展示不直观等问题，难以满足现代金融分析的需求。
      (3) 同时，随着前端技术的发展，特别是 Vue 3、TypeScript 等现代化工具的成熟，为构建高性能的数据可视化平台提供了技术基础。
      (4) 本项目正是在这样的背景下，结合金融领域的实际需求和现代前端技术的优势，打造了一个功能完善、性能优异的数据可视化平台。
      (5) 项目仅关注实际应用，还注重技术的教学价值，通过实验模块帮助开发者掌握相关技术，体现了技术创新和知识传播的双重价值。`,
        showImage: true,
        image: vueshujvbeijing,
      }
    case '4':
      return {
        text: `本项目的技术实现基于以下核心原理：
      1. 组件化开发：采用 Vue 3 的组件化开发思想，将功能模块独立封装，提高代码复用性和维护性；
      2. 响应式原理：利用 Vue 3 的响应式系统和 Composition API，实现数据与视图的实时同步；
      3. 数据可视化：基于 ECharts 的图表渲染原理，实现多种类型的数据可视化展示；
      4. 数据流管理：使用 Pinia 进行状态管理，确保数据流的清晰和可控；
      5. 接口模拟：通过 Mock.js 实现接口数据的模拟，支持开发阶段的独立测试；
      6. 路由管理：使用 Vue Router 实现单页应用的路由控制，提供流畅的页面切换体验；
      7. 样式处理：采用 SCSS 预处理器和 CSS 模块化方案，实现样式的模块化管理；
      8. 类型系统：通过 TypeScript 提供完整的类型支持，提高代码的可维护性和可靠性。
      这些技术原理的综合运用，确保了项目的高性能和良好的用户体验。`,
        showImage: true,
        image: jiagou,
      }
    default:
      return ''
  }
}
