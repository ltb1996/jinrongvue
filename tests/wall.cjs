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
    await p.getByText('综合大屏', { exact: true }).click()
    assert.equal(await peak(), after)
    await tap('恢复模拟数据')
    assert.equal(await peak(), before)
    await p.setViewportSize({ width: 390, height: 844 })
    await p.waitForTimeout(600)
    assert.equal(await p.evaluate(() => document.body.scrollWidth), 390)
    await p.goto(root + 'screen?show=1')
    await p.locator('[data-demo=false]').waitFor()
    await p.getByRole('button', { name: '退出展示' }).click()
    await p.locator('.exhibit').waitFor({ state: 'detached' })
    assert.deepEqual(errors, [])
    console.log(
      '8 simultaneous panels, settings, original row, first-sheet preview, failed import, audit continuity, restore, phone and reduced motion passed',
    )
  } finally {
    await b.close()
  }
})()
