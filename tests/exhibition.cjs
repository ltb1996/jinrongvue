const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const root = (process.env.SITE || 'http://127.0.0.1:15483') + '/#/'
const shots = process.env.SHOTS
const paths = [
  'projectindex?show=1',
  'knowledge?show=1',
  'lab/3?step=2&show=1',
  'lab/2?step=3&show=1',
  'screen?show=1',
  'index?show=1',
]
const ready = [
  '.stage canvas[data-ready],.stage .plan',
  '.map button',
  '.specimen canvas[data-ready],.specimen .flat',
  '.result .preview pre',
  '[data-wall=loans] .canvas svg',
  '.terminal canvas[data-ready]',
]
const sizes = [
  [1366, 768],
  [1440, 900],
  [1536, 864],
  [1920, 1080],
  [2560, 1440],
  [3840, 2160],
]
const errors = []
async function open(b, i, scale = 0.5) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale })
  p.setDefaultTimeout(60000)
  p.on('pageerror', (e) => errors.push([i, e.message]))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push([i, m.text().slice(0, 160)])
  })
  await p.goto(root + paths[i])
  assert.ok((await p.title()).includes('USY'))
  await p.locator(ready[i]).first().waitFor()
  return p
}
async function matrix(b) {
  const report = []
  for (let i = 0; i < paths.length; i++) {
    const p = await open(b, i, i === 4 ? 1 : 0.62)
    await p.reload()
    await p.locator(ready[i]).first().waitFor()
    assert.equal(await p.locator('.opening,vite-error-overlay').count(), 0)
    assert.equal(await p.locator('.exhibit').getAttribute('data-demo'), 'true')
    await p.getByRole('button', { name: '全屏', exact: true }).click()
    await p.waitForFunction(() => document.fullscreenElement)
    await p.evaluate(() => document.exitFullscreen())
    await p.mouse.move(150, 180)
    await p.locator('[data-demo=false]').waitFor()
    if (i === 3) assert.match(await p.locator('.result pre').first().innerText(), /48\.15|48\.39|46\.15/)
    for (const [w, h] of [
      ...sizes,
      ...(i === 4
        ? [
            [1093, 614],
            [1024, 576],
            [911, 512],
          ]
        : []),
    ])
      for (const loss of [0, 135]) {
        await p.setViewportSize({ width: w, height: h - loss })
        await p.waitForTimeout(325)
        const result = await p.evaluate(() => {
          const all = (s) => Array.from(document.querySelectorAll(s))
          const wall = all('[data-wall]')
          const rect = (e) => e.getBoundingClientRect()
          const clipped = all(
            '.ticker button,.rings button,.slice,.peak,.origin,.crest,.item_title,.clock,.actions',
          )
            .filter(
              (e) =>
                e.clientWidth &&
                (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2),
            )
            .map((e) => e.className || e.tagName)
          const chartText = all('[data-wall] .canvas svg text')
            .filter((e) => {
              const r = rect(e),
                t = rect(e.closest('.canvas'))
              return (
                r.width &&
                (r.left < t.left - 2 ||
                  r.top < t.top - 2 ||
                  r.right > t.right + 2 ||
                  r.bottom > t.bottom + 2)
              )
            })
            .map((e) => e.textContent)
          const cut = wall.filter(
            (e) =>
              rect(e).bottom > innerHeight + 0.5 ||
              rect(e).right > innerWidth + 0.5 ||
              rect(e).width < 100,
          )
          return [
            document.body.scrollWidth - innerWidth,
            document.body.scrollHeight - innerHeight,
            wall.length,
            cut.length,
            clipped,
            chartText,
            document.querySelector('h1,strong')?.textContent?.slice(0, 15),
          ]
        })
        report.push([i + 1, w, h - loss, ...result])
        if (result[0] > 0 || result[1] > 1 || result[3] || result[4].length || result[5].length)
          console.log('check', JSON.stringify(report.at(-1)))
        if (i === 4) {
          assert.equal(result[2], 8)
          assert.equal(result[3], 0)
        }
        if (shots && ((w === 1920 && !loss) || (w === 1366 && loss) || (i === 4 && w === 911 && loss))) {
          await p.waitForTimeout(680)
          await p.screenshot({
            path:
              shots + '/' + (w === 1920 ? 'd' : w === 911 ? 'zoom' : 'short') + '-' + (i + 1) + '.jpg',
            quality: 88,
            scale: w === 1920 ? 'css' : 'device',
          })
        }
      }
    await p.close()
    console.log('matrix', i + 1, 'done')
  }
  if (shots) fs.writeFileSync(shots + '/matrix.json', JSON.stringify(report))
  assert.ok(
    report.every((r) => r[3] <= 0 && r[4] <= 1 && !r[6] && !r[7].length && !r[8].length),
    'inspect the overflow report',
  )
}
async function endurance(b) {
  const pages = []
  const metrics = []
  for (const i of [5, 2, 0, 1, 3, 4]) {
    console.log('opening', i + 1)
    const p = await open(b, i, 0.5)
    pages[i] = p
    const c = await p.context().newCDPSession(p)
    await c.send('Performance.enable')
    metrics[i] = async () => {
      await c.send('HeapProfiler.collectGarbage')
      const v = (await c.send('Performance.getMetrics')).metrics
      return Object.fromEntries(
        v
          .filter((x) =>
            ['JSHeapUsedSize', 'Nodes', 'JSEventListeners', 'Documents', 'LayoutCount'].includes(x.name),
          )
          .map((x) => [x.name, x.value]),
      )
    }
  }
  const snapshot = () =>
    Promise.all(
      pages.map((p) =>
        p.evaluate(() => [
          document.querySelector('.exhibit').dataset.demo,
          document
            .querySelector(
              '.stat,.grid article h2,.topics [aria-pressed=true],.result pre,.ticker button,.terminal .note',
            )
            ?.innerText?.slice(0, 45),
        ]),
      ),
    )
  const first = await snapshot()
  await pages[1].bringToFront()
  await pages[1].mouse.move(330, 420, { steps: 4 })
  await pages[1].locator('[data-demo=false]').waitFor()
  assert.deepEqual(
    (await snapshot()).map((row) => row[0]),
    ['true', 'false', 'true', 'true', 'true', 'true'],
  )
  await pages[1].locator('.map button').nth(2).click()
  await pages[3].locator('textarea').fill('throw Error("visitor")')
  console.log('start', JSON.stringify(first))
  const start = Date.now()
  for (const t of [14, 100, 130, 195, 260]) {
    await new Promise((r) => setTimeout(r, Math.max(0, start + t * 1000 - Date.now())))
    const states = await snapshot()
    console.log(
      'elapsed',
      Math.round((Date.now() - start) / 1000),
      JSON.stringify(states),
      JSON.stringify(await Promise.all(metrics.map((f) => f()))),
    )
    if (t === 14) {
      assert.equal(states[1][1], 'ECharts')
      assert.equal(await pages[3].locator('textarea').inputValue(), 'throw Error("visitor")')
    }
    if (t >= 100) assert.ok(states.every((s) => s[0] === 'true'))
    if (t >= 130) assert.match(await pages[3].locator('.result pre').first().innerText(), /新增占比/)
  }
}
;(async () => {
  const b = await chromium.launch({
    channel: process.env.TEST_CHROME ? 'chrome' : undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    await (process.argv.includes('--soak') ? endurance : matrix)(b)
    assert.deepEqual(errors, [])
    console.log('OK')
  } finally {
    console.log('errors', errors)
    await b.close()
  }
})()
