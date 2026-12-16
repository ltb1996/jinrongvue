# USY 第四轮研究记录

## 起点与取舍

在 bbb33b4 的 15487 预览上，先用 Chrome 走过开场、访客、四章、课程、实操、成果、对比和工作簿。独立 Browser skill 未列出（Browser plugin not available），本机验收用项目 Playwright 和 Chrome，原帖另用 Edge 既有会话。第三轮要先学会检索、切换抓取和双轴才能看出两个 48% 的区别。默认结果要在动画前可读，来源与运行过程按需展开。课程和实操入口保持原样。

## 八项数据核对

依据 [本地响应](src/mock/mock-index.ts)、[面板适配](src/atlas/finance/data.ts)、[首表校验](src/atlas/finance/sheet.worker.ts) 和 [表头](src/atlas/finance/schema.ts)。课件名称可以确认，银行真实口径、实时性均无外部凭据。下列原值指课堂输入，和银行原始数据无关。除产品、百分比之外，不补币种、金额倍数或人数单位。

|面板|原字段与可信范围|可复算的关系和不应作的推断|
|---|---|---|
|流量|alarmNum 的 dateList、numList、numList2。六个固定日期，两列各随机 0–1000。本次载入固定。导入用 createtime、numone、numtwo，按首表顺序前六条|逐列找峰，比较同列两行。A、B 的含义和可加性未知，重复日期不合并|
|客户|countDeviceNum 依次把 totalNum、onlineNum、offlineNum、alarmNum 映射到高净值、普通个人、私人银行、年轻客群|四个预设值分别比较。第一列并非总体，分组可能重叠，禁算客户占比|
|交易|countUserNum 的 totalNum 28074、offlineNum 1259、alarmNum 252 是预设，onlineNum 是推导|对公 = 总量 − 零售 − 金融市场 = 26563。三项加回总量后才能解释份额。课件金额和笔数标注冲突|
|放款|installationPlan 的 category、barData、lineData 是预设，rateData 为课件运行时推导的整数字符串|新增 ÷ 余额 × 100 后 toFixed(0)。八九月的比例相差 0.238... 个百分点，用未取整比例相减。不是余额增长率|
|科技|righttopdatanew 的 dateList 和两列 numList、numList2。年份来自课件图例，源码仍有学院注释|同维度后列减前列。最大值仅为绘图尺度，无总分和权重依据|
|产品|ranking 的 name、value，八项预设户均余额，课件标万元|可排序和比较差额。缺少户数及贷款总额，无法重算户均|
|余额|leftBottom 的 gatewayno、createTime、provinceName 是期末、期初和给定净增加额。导入 leftnumone、leftnumtwo、leftnumthree 全部有效行|100005 − 456233 = −356228，与 1115656 不符。展示核对差异且保留原字段，不据此判定原因|
|经营|rightBottom 的 createtime、gatewayno、terminalno、provinceName、alertdetail。默认 40 行，同日，第一数列逐条递增。导入同名字段全有效行|按源行核对某一列的前后差。流入小计为给定值，列间无合计依据。同名 provinceName 在余额中含义不同|

首表要有日期和九个数值字段。保留 Excel 行号和原始单元格，日期单独规范化。拒绝公式、重复必需字段及坏值。导入不替换五组课件样本，恢复时回到本次打开的版本。

## 动态标杆与证据边界

- [Rybin 原帖](https://x.com/rybinfx/status/2105700296760688790) 在本机 Edge 播放，播放器 16.718366 秒。按同一作者、状态编号取得公开媒体作本地研究，1440 方形、60 fps，图像 999 帧，音轨峰值约 −91 dB。逐帧计算色块连通域、长边角度和帧差，分段看画面。0–3 秒目录行内变亮，长词留在原行伸展。4–6 秒粉色词条离开基线再转向。7–9 秒数行并行，短词与长词大小明显不同。11–14 秒长条从斜向甩到近竖直再回落。不能由视频反推作者关节算法。REA 独立的未登录 X 页面不可用。另操作 [WebCrawlerMY](https://felixyu9722.github.io/WebCrawlerMY/) 的启动和反向指针，REA 见画布和独立音轨。对照 [文字定位实现](https://github.com/cyohei9907/web-crawlers) 和 [作者系列说明](https://opensea.io/collection/crawlers-by-slava-rybin/overview)，保留本地可核对的 DOM Range 与 MIT 连杆求解。只牵引副本，避免改写源值。
- [Territory 的屏幕设计](https://territorystudio.com/project/blade-runner-2049/) 展示了座舱屏幕的层级和主次。采用窄高亮、状态色和深色金属，排除损坏屏幕的抖动。对照 [WSJ 项目案例](https://www.cleverfranke.com/project/wsj-custom-studios-setting-the-pace) 的事件时间轴，以及 [GitHub Globe](https://github.blog/engineering/engineering-principles/how-we-built-the-github-globe/) 的方向轨迹与分级策略。两者操作的是案例页与媒体，不据此声称复验了原交互引擎。
- 在 [Seeing Theory](https://seeing-theory.brown.edu/basic-probability/index.html) 拖高蓝柱再投币，观察实测柱与设定柱分离。在 [alg0](https://alg0.dev/) 选冒泡排序，步进并打开代码，结合 [Learnable Programming](https://worrydream.com/LearnableProgramming/) 的执行图解，将字段、计算与业务解释对应。REA 确认前者有 SVG，后者的文章包含视频示例。
- 新查 [Awwwards 数据可视化](https://www.awwwards.com/websites/data-visualization/) 中的 [Sums Lab](https://sumslab.com/) 和 [The Shrinking Apartment](https://awedeco.com/t/the-shrinking-apartment/)。在 Chrome 逐段移动、滚动。前者散开的字、单元阵列、沿路径转移的指示点最后聚成一个可追踪实体，后者固定租金，空间大小和说明随城市联动。REA 都观察到画布。四章采用保持数据身份的空间演算，保留点击和中途改选。未按作品目录排名推定获奖或授权。
- [Why Zero](https://why.zero.university/) 的 1366 × 800 对照轨迹为慢划、折返、快移、停笔、松手、等待恢复、椭圆闭合。指尖压出的高亮和退后的蓝绿色掌面分离，闭环后霜沿笔迹迅速扩张。REA 观察到画布，浏览器公开资源中有 loader_hand、matcap-hand。对照 [Codrops 作者说明](https://tympanus.net/codrops/2026/07/17/zero-the-engineering-behind-a-defiant-interactive-narrative/) 与 [工作室说明](https://bunqlabs.com/insights/codrops-case-study-zero-engineering) 中的方向传播和性能采样。分析原站公开音频，环境、拖动、进手、开场片段分别约 50.94、0.38、0.67、8.86 秒。拖动起始频谱重心高于环境声。资源文件名和长度不代表精确触发时刻。未确认复用许可，参考素材不进站点和仓库。
