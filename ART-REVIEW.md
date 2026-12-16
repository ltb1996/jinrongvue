# USY 第三轮艺术验收

在 `codex/usy-atlas` 上从 [第二轮检查点 6c73923](https://github.com/ltb1996/jinrongvue/blob/6c73923/ART-REVIEW.md) 接续。当前为人工验收候选。沿用题键、计分、金融口径、导入范围、核心技术和技术实操主界面。未合并或发布。

按 [README](README.md) 启动。下方为仓库默认预览端口 15483。本轮本机演示端口为 15487，离线对照页为 `验收.local/第三轮/打开验收.html`，与参考画面、演示录像一起留在本机。

## 先看三个相邻月份怎样入图

1. 打开[跨行抓取](http://127.0.0.1:15483/#/index?read=1)，或在[金融数据总览](http://127.0.0.1:15483/#/index)检索「贷款」。看三只足分别抓住七月、贷款余额和新增放款。脚尖着地才选中，副本经蛛丝牵引落到各自的横轴标签与柱位。接着看八月和九月。按课件取整，三次计算分别为 11 ÷ 24 ≈ 46%、13 ÷ 27 ≈ 48%、15 ÷ 31 ≈ 48%。浅色背景柱用于比较，来自同一组数据中没有演示抓取的月份。
2. 点七月的余额，再按 Shift 点新增放款。点数值改抓原值，点左边行号核对来源。改选会中断当前动作。桌面上，待机时把鼠标从原文移到图表再移出，观察探头和步态。窄屏长字段可能分成多次停靠，每次至多取四个词。
3. 切换「字段核对」，观察六足同时锁定一个月的字段和原值。点五月柱形，从数据点反查字段，核对 11 ÷ 25 × 100 = 44%。「新增占比」单独绘图，金额单位保留待核标识。可暂停、倍速、跳过、回放、关闭。点「近观」拖动视角，再还原。
4. 「核对源记录」可固定一条比较另一条，也可让蜘蛛追踪当前条。「精确分析」打开原有八个面板。搜索范围为本页数据，图中一次最多展示连续 12 条，仍能逐条反查。
5. 下载空模板，按首表十列填一行日期和九个数值。将 numone 临时填成文本，观察错误停在首个异常行和字段。修复后重选，在校验回放中点流量、余额和经营，切换原始行预览。确认应用后按原规则分发，检索 provinceName，核对经营面板中对应字段。最后恢复模拟数据。解析和校验由本地 Worker 完成，抓取演示回放真实校验结果，动画进度不代表计算耗时。

## 动作与美术自检

- [机构](src/atlas/spider/machine.ts)使用分段装甲、叉耳、转轴、推杆、散热片和夹爪，靠不同粗糙度、环境反射和落影区分表面。未使用自发光材质和辉光后处理。近观时检查斜视角下外壳与关节的层次。普通尺寸下仍难辨认小型紧固件。
- [步态与牵引](src/atlas/spider/hunt.ts)按 DOM Range 取文字边界，按整体行程为触点分配独立足，六点抓取时预留对角支撑。[跨行抓取](src/atlas/spider/reading.ts)按实际字体和换行拆分停靠点。按落足顺序锁定，松爪后用带距离约束的线段牵引副本。返程先按速度预判换足，固定上下连杆长度，先求踝部折叠位置，再求膝关节。改选目标会中断上轮。长字段可能换行，取末行接触。采用运动学和程序化重心变化，未做完整刚体载荷仿真。
- 播放了 [Slava Rybin 的 Crawlers 系列](https://opensea.io/collection/crawlers-by-slava-rybin/overview)中的五段演示，并将其中一段与 USY 实录同步播放。另在 [Verse 的 Canomerus Flagi](https://iframe.verse.works/items/ethereum/0xb8c2b09a40a3cc99e7da0daad0bf0177186bb276/425) 中移动指针、点击、反向再移出。REA 观察到展示页与嵌入层，动作判断来自浏览器实操。可见作者作品的前身会先转向，各足随后重新排布。USY 增加探头先行、重心下压与分次落足。原演示能连续穿行目录、段落和表格，抽取节奏更突然。USY 在真实字段间停留更久，止于本页记录、图形和工作簿校验。
- [指定 X 原帖](https://x.com/rybinfx/status/2105700296760688790)未能直接播放，[微博转载](https://weibo.com/2/detail/5349502249862043)只确认到画面，另实际播放了[署名转载](https://www.youtube.com/watch?v=v0dNl-gxnZ0)。验收页分两组对照，左侧分别为作者系列和转载的间隔采样，右侧为 USY 两段 Chrome 实录。不能据此确认系列演示与指定原片逐帧一致。
- 结合 REA 页面结构、运行交互与公开源码，研究 [cyohei9907 的文字定位](https://github.com/cyohei9907/web-crawlers)、[WebCrawlerMY 实例](https://felixyu9722.github.io/WebCrawlerMY/) 的启动、指针反应及点击状态。[ArtStation 指定页](https://seventhdream.artstation.com/projects/2BaR4g)停在访问验证，未据此认定结构细节或复用许可。实际操作 [Procedural Spider](https://proceduralspider.netlify.app/) 和 [Verlet 蛛网](https://subprotocol.com/verlet-js/examples/spiderweb.html)，从 [Majid Manzarpour](https://github.com/majidmanzarpour/threejs-procedural-spider) 和 [Sub Protocol](https://github.com/subprotocol/verlet-js) 的 MIT 实现适配两段 IK、抬足曲线及距离约束。[许可随站点分发](public/SPIDER-LICENSES.txt)。
- 参考 [Bitfeed](https://bitfeed.live/)、[方向流动](https://vasturiano.github.io/3d-force-graph/example/directional-links-particles/) 和[关联高亮](https://vasturiano.github.io/3d-force-graph/example/highlight/)的组织方式。这里采用可反查的 SVG 分组和真实字段路径，避免生成不存在的资金关系。只有本地样本和本地工作簿，无公网采集或实时银行服务。

## 冰面与四章

在[开场](http://127.0.0.1:15483/#/login?replay=1)停留、按住慢画、快速横划、反向、重复覆盖、松手，观察几秒后结霜。画一个闭合圈并松手，或用 Enter 进入。触摸中止不触发进入。可静音、跳过和重播。

在 [Why Zero](https://why.zero.university/) 做同坐标序列对照，结合 REA、[团队说明](https://bunqlabs.com/insights/codrops-case-study-zero-engineering)和 [Codrops 作者拆解](https://tympanus.net/codrops/2026/07/17/zero-the-engineering-behind-a-defiant-interactive-narrative/)研究手势、恢复及揭示。未确认其专有模型、贴图、声音及源码有整包移植授权。USY 使用独立的[手部网格](src/atlas/ice/palm.ts)、[双缓冲热量场和折射](src/atlas/ice/frost.ts)、[等距采样和闭合识别](src/atlas/ice/loop.ts)。原站的指节更隐入冰层，局部裂纹与手的边界更自然。USY 将压力、热量、余温分别存入反馈纹理。食指受压时指腹变扁，其他三指随之收拢。闭合后按住可先观察圈内消融，继续划出圈会撤销预览，松手时仍闭合才打开极地实景。无 WebGL 时降级为可绘制并返霜的二维画布。

[四章](http://127.0.0.1:15483/#/projectindex)按冰山、海域、冰架与蓝冰洞切换。对照了 [White Desert](https://white-desert.com/)、[3D Ice](https://3d-ice.com/) 和 [AI in Banking](https://ai-in-banking-ux-design.videinfra.com/) 的镜头、选区和文字位置。[Igloo](https://www.igloo.inc/) 在本次无头环境未完成场景呈现。点「阅读全文」逐页操作[八幅图解](src/atlas/ChapterPlate.vue)。架构路径对应当前 Worker、数据映射和视图。[极地实拍和冰材质署名](public/polar/credits.txt)保留各自许可。旧配图不再由课程和项目页面加载。

## 五课与六套模型

[机械表](https://ciechanow.ski/mechanical-watch/)的部件观察和分步操作用于审视课堂因果关系。五门课共 17 个知识点，增加[可操作图解](src/atlas/Plate.vue)与分页阅读。保留立体拆解、七天数列的真实 ECharts 绘图及[放款立体对照](http://127.0.0.1:15483/#/knowledge)。未逐件重建原有三维器材。请重点确认初学者能否从操作结果理解原因。

| 操作入口 | 观察目标 |
| --- | --- |
| [Vue 3](http://127.0.0.1:15483/#/lab/1?step=2) | 断开 B，父级加一，观察 16 与 15。重新绑定后同步。比较 v-if 的移除和 v-show 的隐藏。 |
| [JavaScript](http://127.0.0.1:15483/#/lab/2?step=2) | 逐步调度，先输出 A、B，再看微任务 C 与定时器 D。试着删除自身属性，或重建闭包计数器。 |
| [ECharts](http://127.0.0.1:15483/#/lab/3?step=2) | 拖动周五，切换量程，核对 135 在 300 和 600 下的相对高度。进入实现页检查数据延续。 |
| [Mock.js](http://127.0.0.1:15483/#/lab/4?step=2) | 生成三条记录，再把上限固定为 18 重新生成。切换路径查看未命中分支。 |
| [Axios](http://127.0.0.1:15483/#/lab/5?step=2) | 本地适配器模拟 404 后修复，再移除标识触发 403。观察两个响应分支。 |

## 工程证据与人工边界

2026-12-16 在本机 Chrome 上运行类型检查、生产构建及 [课程与视频](tests/journey.cjs)、[实验与计分](tests/labs.cjs)、[八面板与工作簿](tests/finance.cjs)、[足尖落点](tests/spider.cjs)、[跨行与柱位](tests/reading.cjs)、[模型与手势](tests/space.cjs)、[视口](tests/viewport.cjs)、[阅读器内部](tests/readers.cjs)检查。另在 Node 中运行[连杆测试](tests/linkage.cjs)，模拟三档尺寸下的急转和折叠，检查上、下臂长度。通过禁用 WebGL 复验绘制、触摸取消、静态金融分析及量程。共享三维模块约 526 kB，构建有大于 500 kB 的提示。保留按需加载。

人工待验包括原站对照观感、低配置课堂设备、真实手机手感、其他浏览器内核和学生能否独立理解数据处理。自动化结果不代表艺术定稿。
