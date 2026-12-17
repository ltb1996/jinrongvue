// Render a review wall from the actual pages, one live WebGL view at a time.
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const folder = path.resolve(process.env.SHOTS || '验收.local/六屏')
const base = process.env.SITE || 'http://127.0.0.1:15483'
const targets = [
  ['项目介绍', '放款记录与图形', 'projectindex?show=1', '.stage canvas[data-ready]'],
  ['核心技术', '数据处理与视图更新', 'knowledge?show=1', '.map button'],
  ['三维原理', '图表渲染与坐标映射', 'lab/3?step=2&show=1', '.specimen canvas[data-ready]'],
  ['技术实操', '放款占比计算', 'lab/2?step=3&show=1', '.preview pre'],
  ['金融综合大屏', '八项指标同屏', 'screen?show=1', '[data-wall=cash] button'],
  ['机械蜘蛛', '字段抓取与数据反查', 'index?show=1', '.terminal canvas[data-ready]'],
]
;(async () => {
  fs.mkdirSync(folder, { recursive: true })
  const b = await chromium.launch({
    channel: process.env.TEST_CHROME ? 'chrome' : undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const images = []
    for (const [title, caption, route, selector] of targets) {
      const p = await b.newPage({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 0.85 })
      p.setDefaultTimeout(45000)
      await p.goto(base + '/#/' + route)
      await p.locator(selector).first().waitFor()
      await p.waitForTimeout(route.startsWith('index') ? 3500 : 1150)
      const data = await p.screenshot({ type: 'jpeg', quality: 93 })
      images.push('data:image/jpeg;base64,' + data.toString('base64'))
      console.log(title, await p.title())
      await p.close()
    }
    const p = await b.newPage({ viewport: { width: 2160, height: 1040 }, deviceScaleFactor: 1 })
    await p.setContent(
      `<!doctype html><meta charset=utf-8><style>
 *{box-sizing:border-box}
 body{margin:0;color:#f0f3f6;background:linear-gradient(180deg,#182128 0,#0b1014 44%,#10161a 72%,#060a0d);font-family:'Segoe UI','Microsoft YaHei',sans-serif;padding:0 54px}
 header{display:flex;align-items:center;gap:32px;height:107px;border-bottom:1px solid #394248;margin-bottom:32px}
 header b{font:900 43px Arial;letter-spacing:-.06em}
 h1{font-size:26px;letter-spacing:.06em;font-weight:500;margin:0}
 header span{margin-left:auto;color:#a2b6be;font-size:18px}
 main{display:grid;grid-template-columns:repeat(3,1fr);gap:23px 26px}
 img{display:block;width:100%;border:7px solid #050607;box-shadow:0 0 0 1px #3d464a,0 13px 24px #0009;border-radius:4px}
 figure{margin:0}
 figcaption{display:flex;align-items:center;gap:16px;height:55px;font-size:21px;font-weight:600}
 figcaption span{font:17px Consolas;color:#99e0cf}
 small{font-size:17px;color:#a7b4ba;font-weight:400}
 </style><header><b>USY</b><h1>金融数据可视化 · 教学楼六屏预览</h1><span>浏览器运行画面　/　模拟排列</span></header><main>` +
        targets
          .map(
            ([a, c], i) =>
              '<figure><img src="' +
              images[i] +
              '"><figcaption><span>0' +
              (i + 1) +
              '</span>' +
              a +
              '<small>' +
              c +
              '</small></figcaption></figure>',
          )
          .join('') +
        '</main>',
    )
    await p.screenshot({ path: path.join(folder, '六屏预览.jpg'), fullPage: true, quality: 94 })
  } finally {
    await b.close()
  }
})()
