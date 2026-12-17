const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const XLSX = require('xlsx')
const root = (process.env.SITE || 'http://127.0.0.1:15483') + '/#/'
const headers = [
  'createtime',
  'numone',
  'numtwo',
  'leftnumone',
  'leftnumtwo',
  'leftnumthree',
  'gatewayno',
  'terminalno',
  'provinceName',
  'alertdetail',
]
function book(bad) {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([
      headers,
      ...Array.from({ length: 9 }, (_, i) => [
        45292 + i,
        bad ? 'bad' : i + 100.125,
        0,
        500 + i,
        400,
        100,
        610 + i,
        120,
        21,
        930,
      ]),
    ]),
    '首表',
  )
  return {
    name: 'test.xlsx',
    mimeType: 'application/octet-stream',
    buffer: XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }),
  }
}
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1366, height: 633 }, reducedMotion: 'reduce' })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const loc = (s) => p.locator(s)
  const tap = (name) => p.getByRole('button', { name, exact: true }).click()
  const peak = () => loc('.peak').innerText()
  try {
    await p.goto(root + 'screen')
    await loc('.wall').waitFor()
    const nav = loc('nav[aria-label="主导航"]')
    const order = ['项目介绍', '核心技术', '技术实操', '项目成果', '综合大屏']
    assert.deepEqual(await nav.locator('a').allTextContents(), order)
    assert.equal(await nav.locator('a.active').innerText(), '综合大屏')
    assert.equal(await loc('[data-wall]').count(), 8)
    assert.equal(await loc('.rings button').count(), 4)
    assert.equal(await loc('.wall .plot .canvas svg').count(), 5)
    const before = await peak()
    await tap('显示设置')
    await loc('#settings').waitFor()
    await p.keyboard.press('Escape')
    await loc('.rings button').nth(1).click()
    await loc('tr.selected').filter({ hasText: '79930' }).waitFor()
    await p.keyboard.press('Escape')
    await tap('上传文件')
    const file = loc('input[type=file]')
    await file.setInputFiles(book(false))
    await tap('应用到三个面板')
    await loc('.peak').filter({ hasText: '105.125' }).waitFor()
    assert.match(await loc('[data-wall=cash] .ticker').innerText(), /610/)
    assert.match(await loc('[data-wall=balances] .ticker').innerText(), /500/)
    await tap('上传文件')
    await file.setInputFiles(book(true))
    await loc('[role=alert]').waitFor()
    assert.equal(await p.getByText('应用到三个面板').count(), 0)
    await p.keyboard.press('Escape')
    const after = await peak()
    assert.match(after, /105\.125/)
    await loc('[data-wall=traffic] h2 button').click()
    assert.equal(await loc('dialog[open] tbody tr').count(), 6)
    await p.keyboard.press('Escape')
    await p.getByText('数据核验', { exact: true }).click()
    await loc('[data-panel=traffic]').waitFor()
    assert.match(await loc('.board header .sub').first().innerText(), /test.xlsx/)
    assert.equal(await nav.locator('a.active').innerText(), '项目成果')
    assert.equal(await loc('.board header a[href="#/screen"]').count(), 0)
    await nav.getByRole('link', { name: '综合大屏' }).click()
    await loc('.wall').waitFor()
    assert.equal(await peak(), after)
    await tap('恢复模拟数据')
    assert.equal(await peak(), before)
    const sizes = [
      [1366, 768],
      [1440, 900],
      [1536, 864],
      [1920, 1080],
      [2560, 1440],
      [3840, 2160],
      [1093, 614],
      [1024, 576],
      [911, 512],
    ]
    for (const [width, h] of sizes) {
      for (const height of [h, h - 135]) {
        await p.setViewportSize({ width, height })
        await p.waitForTimeout(300)
        const issues = await p.evaluate(() => {
          const elements = (selector) => Array.from(document.querySelectorAll(selector))
          const cut = elements('[data-wall], .mast nav a, .wall .crest button, .wall .crest a').filter(
            (el) => {
              const r = el.getBoundingClientRect()
              return r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1
            },
          )
          const overflow = elements(
            '.ticker button,.rings button,.actions,.crest,.clock,.item_title',
          ).filter((el) => el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2)
          const labels = elements('.wall .canvas svg text').filter((el) => {
            const r = el.getBoundingClientRect(),
              parent = el.closest('.canvas').getBoundingClientRect()
            return (
              r.width &&
              (r.top < parent.top - 2 ||
                r.bottom > parent.bottom + 2 ||
                r.left < parent.left - 2 ||
                r.right > parent.right + 2)
            )
          })
          return [
            document.body.scrollHeight - innerHeight,
            document.body.scrollWidth - innerWidth,
            ...cut
              .concat(overflow, labels)
              .map((el) => el.className?.baseVal || el.textContent.slice(0, 14)),
          ]
        })
        assert.deepEqual(issues, [0, 0], width + 'x' + height + ' ' + JSON.stringify(issues))
      }
    }
    await p.setViewportSize({ width: 375, height: 667 })
    await tap('导航 ☰')
    assert.deepEqual(await loc('.mast dialog[open] a').allTextContents(), order)
    await p.keyboard.press('Escape')
    await p.setViewportSize({ width: 390, height: 844 })
    await p.waitForTimeout(600)
    assert.equal(await p.evaluate(() => document.body.scrollWidth), 390)
    await p.getByRole('link', { name: '进入展示' }).click()
    await loc('.mast').waitFor({ state: 'detached' })
    await p.locator('[data-demo=false]').waitFor()
    await p.getByRole('button', { name: '退出展示' }).click()
    await p.locator('.exhibit').waitFor({ state: 'detached' })
    await nav.getByRole('link', { name: '综合大屏' }).waitFor()
    assert.deepEqual(errors, [])
    console.log(
      '5 sibling links, 18 layouts with navigation, 8 simultaneous panels, settings, original row, first-sheet preview, failed import, audit continuity, restore, phone and reduced motion passed',
    )
  } finally {
    await b.close()
  }
})()
