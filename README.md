# USY 金融数据可视化

[教学楼六屏入口与复验说明](EXHIBITION.md) · [动态验收与复制网址](http://127.0.0.1:15483/exhibit.html) · [综合大屏](http://127.0.0.1:15483/#/screen)

主导航有五个并列板块。项目成果保留机械蜘蛛和数据分析，第五项「综合大屏」同时展示八个面板。普通教学从冰面开始，直达综合大屏和展示链接时跳过开场。声音默认开启，若浏览器限制自动播放，首次交互时启动。画圈松手或点「直接进入」进入四章，跳过开场可到登录页。普通教学刷新后，完成或跳过开场会回到原页面。[第四轮艺术验收](ART-REVIEW.md)包括机械蜘蛛、开场和四章的操作路线。[研究记录](ROUND4.md)列出八个面板的来源和口径。网站使用 Vue 3、TypeScript、Pinia、Vue Router、Vite、Three.js 和 ECharts。登录注册沿用前端演示规则，请勿填写真实密码。

## 启动和复验

Windows 装好 Node.js 后，双击 `启动USY.cmd` 可安装缺失的依赖、构建并打开本机预览。关闭预览窗口会停止服务。也可从项目根目录执行下列命令。本次使用 Node.js 26.13.0、npm 11.20.0 和 Playwright 1.59.1。

```powershell
npm ci
npm run type-check
npm run build
npm run preview -- --host 127.0.0.1 --port 15483 --strictPort
```

浏览器打开 [登录页](http://127.0.0.1:15483/#/login)。开发模式可用 `npm run dev`。路由使用哈希，部署时需完整保留 `dist` 目录结构并用 HTTP 提供文件。首次安装需联网，第一课 Vue 沿用课件外部视频，其他四课为仓库内视频。

在另一个 PowerShell 窗口执行浏览器测试。若外部课程视频需代理，可通过当前进程的 `TEST_PROXY` 指定浏览器代理。可选的 `SHOTS` 指向已有的本地截图目录。

```powershell
npx playwright install chromium
$env:SITE = 'http://127.0.0.1:15483'
npm run test:browser
npm run test:space
npm run test:viewport
```

三组测试默认使用 Playwright Chromium。在安装了 Chrome 的电脑上，可先设置 `$env:TEST_CHROME = '1'`。三维测试需要能创建 WebGL 2 上下文，测试末尾另启一个禁用 WebGL 的浏览器。视口测试核对页面根节点横纵方向的溢出。test:browser 还检查阅读器、弹窗、SVG 标签和机械足与文字的实际接触位置。

## 课堂路线与实现

- [四章序言](http://127.0.0.1:15483/#/projectindex)支持点章、触屏横划和章节栏左右键。用图形旁的操作按钮切换放款月份、放大两个 48% 的差异、演示导入范围和调整柱图量程。点「阅读全文」逐页操作八幅图解。[技术关系图](http://127.0.0.1:15483/#/knowledge)可跟踪一笔放款，依次查看模拟响应、请求、计算、状态和图形。2024 年 9 月的新增为 15，余额为 31，按课件取整得到 48%。教学样本独立运行，答题、实验输出都不会写入成果页。
- [实验目录](http://127.0.0.1:15483/#/basicoperate/shoppage)保留五科各四步。Vue 展示可交互的预设组件，JavaScript 由独立 Worker 中的 QuickJS 同步执行，ECharts 根据七个输入值绘图，Mock.js 按范围生成样本，Axios 用本地适配器演示成功和失败。仅 JavaScript 可编辑整段脚本，限制为 16 MiB、约 0.9 秒，不提供 DOM 和网络。静态课件示例另行标出。
- [第五课习题](http://127.0.0.1:15483/#/lab/5?step=4)可试算、提交全部和看成绩。每课五题，流程固定 50 分，每答对一题加 2 分。提交锁定五课，重新作答清空本课并恢复编辑，刷新清空作答。每课 JSON 导出沿用原题、选项与答案。
- [项目成果](http://127.0.0.1:15483/#/index)、[数据核验](http://127.0.0.1:15483/#/index?mode=audit)和[综合大屏](http://127.0.0.1:15483/#/screen)的八项指标共用 [原模拟数据工厂](src/mock/mock-index.ts)。[字段映射](src/atlas/finance/data.ts)供图形和明细共用。默认对比八、九月放款。拖选两个月份，点问题或用「单步」观察计算。点公式查来源，「改数试算」只改临时副本。进入「字段检索」可以按字段和值搜索、点选多个指标、反查图形、拖动近观。点「关闭蜘蛛」回到原有数据视图，打开「核对」可定位记录，固定一条后切换到另一条比较同列差额。百分比差使用百分点。随机样本在页面本次打开后保持不变。
- 在[跨行抓取](http://127.0.0.1:15483/#/index?read=1)中，蜘蛛按页面上的实际文字位置依次抓取月份与指标，副本落在对应的柱位，计算随月份更新。输入「贷款」也能进入。点词或原值改变目标，按住 Shift 可多选，点行号查看来源。切回「字段核对」可看六足同时锁定一条记录。
- Excel 先在本地 Worker 预检，界面可下载包含[十个必填字段](src/atlas/finance/schema.ts)的空白模板。仅取 `.xls` 或 `.xlsx` 第一张表，最多 5 MB、10000 行数据和 100 列。必填字段拒绝公式、缺值、错误日期和非数值。确认应用后，流量取前六条，现金余额和经营现金取全部，另外五项仍为模拟值。失败保留现有数据，支持撤回。显示偏好保存在本机，刷新清除导入内容。

## 第一轮参考与第二轮调整

本轮用 Playwright 实操公开页面，结合 REA、CDP 查看序章与图表的图层、时序和状态切换。下表是观察后用于本站的机制。视觉、图形和交互独立实现，未打包参考站的专有代码或美术素材。

| 场景 | 参考 | 应用与修正 |
| --- | --- | --- |
| 登录与注册 | [GitHub 登录](https://github.com/login) | 让键盘顺序和错误位置贴合表单，左侧可暂停的线纹独立绘制 |
| 序言、背景与原理 | [Vide Infra](https://ai-in-banking-ux-design.videinfra.com/) | 观察 Canvas、SVG 与正文分层。第二轮用可变曲面表现七张印有数据的票据，快速切章可打断，正文单独阅读 |
| 技术关系与样本 | [Histography](https://histography.io/) | 选中一个节点，保留邻接关系和当前上下文，增加同一记录的五步跟踪 |
| 课程与实验目录 | [Three.js Journey](https://threejs-journey.com/lessons/introduction) · [JavaScript.info](https://javascript.info/variables) | 视频、课序和长文分区，实验入口先选技术，目录再列内容与难度 |
| 实验工作台 | [Vue 教程](https://vuejs.org/tutorial/) · [Grid Garden](https://cssgridgarden.com/) | 对照代码和结果，输入改变后清除旧结果，窄屏保留当前结果并提供完整代码阅读 |
| 习题与考核 | [Flexbox Froggy](https://flexboxfroggy.com/#en) | 区分状态反馈与进入下一步，保持原提交时机，单列试算与已提交成绩 |
| 金融总览与分析 | [Our World in Data](https://ourworldindata.org/grapher/life-expectancy) | 图表与数据表共用来源，沿选中点进入原行，比较两条记录 |
| 导入与设置 | [Papa Parse 交互演示](https://www.papaparse.com/demo) | 输入、预检、应用分开，列出错误行列和影响范围，独立保存显示设置 |

复用 [QuickJS 与其 WASM 封装](https://github.com/justjake/quickjs-emscripten)、[fflate](https://github.com/101arrowz/fflate)、[Mock.js](https://github.com/nuysoft/Mock) 等 MIT 组件，以及 Apache-2.0 的 [ECharts](https://github.com/apache/echarts) 和 [SheetJS CE](https://docs.sheetjs.com/docs/getting-started/installation/nodejs/)。[构建配置](vite.config.ts)在开发和生产中把 Mock.js 1.1.0 的占位参数求值改为 JSON 解析，升级须复核。构建产物附 `THIRD-PARTY-NOTICES.txt`。

## 第一轮工程检查点与业务边界

第三轮接续第二轮检查点 `6c73923`，设计、测试与待验项目见[历史记录](ART-REVIEW.md)。第一轮基线 `dev-xcy@1316f61`，检查点依次为教学 `14cbe91`、实验 `0205f4e`、面板 `b63bda5`、样本跟踪 `62a4d3a`、原行定位 `070a8f9`、完整构建 `b4fad6f`。本地 P0–P1 基线保留于 `docs/usy-research/`，不随本分支上传。

- 两次构建的 126 个文件路径及 SHA-256 一致，其中一次使用隔离目录和锁文件全新安装。类型检查通过。
- [全站回归](tests/journey.cjs)在 Chromium 1440、820、390 像素宽度覆盖原 19 个常规地址、键盘、触屏模拟、减弱动效、五课视频播放及无效编号。原空白的 `/home` 现在转入 `/index`。尚未完成实体手机和其他浏览器内核验收。
- [实验回归](tests/labs.cjs)覆盖运行错误与超时后重试、25 题、五份导出及 50、58、52、100 分。存在本地 P0 文件时逐项比对原版 JSON，本次已比对通过。[金融回归](tests/finance.cjs)覆盖八个面板、跨帧数值、行定位、两种工作簿、错误保留原值、撤回和偏好恢复。
- 待课程方决定正式账号、找回流程、流程分与课纲差异、题键及导出含答案的范围。待数据方明确交易金额与笔数、客户分类重叠、金额单位、现金字段及雷达评分口径。当前保留课件值和待核标识，未接入银行服务。正式合并及发布需另行确认。
