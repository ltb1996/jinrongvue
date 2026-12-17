const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const XLSX = require('xlsx')
const fs = require('node:fs')
const labels = [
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
function file(name, rows) {
  const w = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(w, XLSX.utils.aoa_to_sheet(rows), '课程')
  XLSX.utils.book_append_sheet(w, XLSX.utils.aoa_to_sheet([[987654]]), '忽略')
  return {
    name,
    mimeType: 'application/octet-stream',
    buffer: XLSX.write(w, { type: 'buffer', bookType: name.endsWith('.xls') ? 'xls' : 'xlsx' }),
  }
}
const rows = Array.from({ length: 8 }, (_, i) => [
  45292 + i,
  i ? 100 * (i + 1) : 100.1234567,
  i ? 700 - i : 0,
  500 + i,
  400,
  100,
  610 + i,
  120,
  21,
  930,
])
const fixtures = 'docs/usy-research/p0/fixtures/'
;(async () => {
  const b = await chromium.launch({ channel: process.env.TEST_CHROME ? 'chrome' : undefined })
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 920 }, deviceScaleFactor: 0.6 })
    const errors = []
    p.on('pageerror', (e) => {
      console.log('page', e.message)
      errors.push(e.message)
    })
    p.on('response', (r) => {
      if (r.status() >= 400) console.log(r.status(), r.url().split('?')[0])
    })
    p.on('console', (c) => {
      if (c.type() === 'error') console.log(c.text().slice(0, 130))
    })
    p.setDefaultTimeout(10000)
    await p.goto((process.env.SITE || 'http://127.0.0.1:15482') + '/#/home')
    await p.getByText('跳过开场 →', { exact: true }).click()
    const shot = async (name) => {
      if (process.env.SHOTS) {
        await p.waitForTimeout(440)
        await p.screenshot({ path: process.env.SHOTS + '/' + name + '.jpg', quality: 82 })
      }
    }
    const button = (name) => p.getByRole('button', { name, exact: true })
    const click = (name) => button(name).click()
    const area = (k) => p.locator('[data-panel="' + k + '"]')
    const panel = async (k) => p.locator('[data-open="' + k + '"]').click()
    const open = async (k) => {
      await panel(k)
      await area(k).locator('.heading button').click()
      await p.locator('dialog[open] tbody tr').first().waitFor()
    }
    const close = async () => {
      await p.keyboard.press('Escape')
      await p.locator('dialog[open]').waitFor({ state: 'hidden' })
    }
    const table = () => p.locator('dialog[open] tbody tr').allTextContents()
    await p.locator('.board').waitFor()
    assert.equal(await p.locator('[data-open]').count(), 8)
    await click('关闭蜘蛛')
    const read = async (k) => {
      await open(k)
      const t = await table()
      await close()
      return t
    }
    const expected = {
      clients: 4,
      trades: 3,
      loans: 6,
      radar: 6,
      products: 8,
      traffic: 6,
      cash: 40,
      balances: 20,
    }
    const before = {}
    for (const [k, n] of Object.entries(expected)) {
      before[k] = await read(k)
      assert.equal(before[k].length, n)
    }
    await panel('clients')
    await area('clients').locator('.clientsList button').nth(1).click()
    await p.locator('dialog[open] .focus').filter({ hasText: '79930' }).waitFor()
    await close()
    await panel('balances')
    await area('balances').getByLabel('下一条').click()
    const line = await area('balances').locator('.row span').innerText()
    await open('balances')
    assert.equal(await p.locator('dialog[open] tr.selected button').innerText(), line.match(/\d+/)[0])
    await close()
    assert.match(before.trades[0], /26563/)
    assert.match(before.clients[1], /79930/)
    assert.match(before.loans[0], /241042/)
    await area('cash').getByLabel('上一条').click()
    await click('导入 Excel ↑')
    const input = p.locator('input[type=file]')
    async function reject(f) {
      await input.setInputFiles(f)
      await p
        .locator('[role=alert]')
        .waitFor({ timeout: 16000 })
        .catch(async (e) => {
          console.log((await p.locator('body').innerText()).slice(-420))
          throw e
        })
      assert.equal(await button('应用到三个面板').count(), 0)
    }
    for (const [name, alt] of [
      ['wrong.xlsx', [['wrong'], [10]]],
      ['empty.xlsx', []],
      ['eight.xlsx', [labels, rows[0], [45293, 'bad', ...rows[1].slice(2)]]],
      ['damaged.xlsx', null],
    ]) {
      await reject(
        fs.existsSync(fixtures + name)
          ? fixtures + name
          : alt
            ? file(name, alt)
            : { name, mimeType: 'application/octet-stream', buffer: Buffer.from('invalid') },
      )
      console.log(name, (await p.locator('[role=alert]').innerText()).slice(0, 85))
    }
    await reject(file('date.xlsx', [labels, ['2023-02-29', ...rows[0].slice(1)]]))
    await reject(file('dup.xlsx', [[...labels, 'numtwo'], rows[0]]))
    await reject(file('missing.xlsx', [labels, rows[0].slice(0, -1)]))
    await reject(file('formula.xlsx', [labels, [45292, { t: 'n', f: '2+3', v: 5 }, ...rows[0].slice(2)]]))
    const dl = p.waitForEvent('download')
    await click('下载空白模板 ↓')
    const template = XLSX.readFile(await (await dl).path())
    assert.deepEqual(
      XLSX.utils.sheet_to_json(template.Sheets[template.SheetNames[0]], { header: 1 })[0],
      labels,
    )
    const legacy = 'legacy.xls'
    await input.setInputFiles(
      fs.existsSync(fixtures + legacy) ? fixtures + legacy : file(legacy, [labels, ...rows.slice(0, 3)]),
    )
    await click('应用到三个面板')
    assert.equal((await read('traffic')).length, 3)
    await click('导入 Excel ↑')
    await reject(file('wrong.xlsx', [['wrong'], [21]]))
    await close()
    assert.equal((await read('traffic')).length, 3)
    await click('导入 Excel ↑')
    await input.setInputFiles(file('clean.xlsx', [labels, ...rows]))
    await button('应用到三个面板').waitFor()
    await shot('verify')
    await click('应用到三个面板')
    for (const k of ['clients', 'trades', 'loans', 'radar', 'products'])
      assert.deepEqual(await read(k), before[k])
    for (const k of ['cash', 'balances']) assert.equal((await read(k)).length, 8)
    await open('traffic')
    const stable = await table()
    assert.equal(stable.length, 6)
    assert.match(stable[0], /2024-01-01100.12345670/)
    const path = () =>
      p
        .locator('dialog[open] .canvas svg path')
        .evaluateAll((list) => list.map((p) => p.getAttribute('d')).join(''))
    await p.waitForTimeout(600)
    const old = await path()
    assert(old.length > 50)
    await p.waitForTimeout(700)
    assert.equal(old, await path())
    assert.deepEqual(stable, await table())
    await click('固定本条作比较')
    await p.locator('dialog[open]').getByRole('button', { name: '下一条' }).click()
    assert.match(await p.locator('.analysis').innerText(), /99\.8765433/)
    assert.match(await p.locator('.focus').innerText(), /2024-01-02/)
    await shot('inspect')
    await click('只看表格')
    assert.deepEqual(stable, await table())
    await close()
    await click('显示设置')
    for (const box of await p.getByRole('checkbox').all()) await box.click()
    await close()
    await p.reload()
    await p.getByText('跳过开场 →', { exact: true }).click()
    await p.locator('.board.compact').waitFor()
    assert.equal(await p.locator('.imported').count(), 0)
    await click('显示设置')
    assert.deepEqual(await p.getByRole('checkbox').evaluateAll((xs) => xs.map((x) => x.checked)), [
      true,
      false,
      false,
    ])
    await close()
    await p.setViewportSize({ width: 360, height: 800 })
    await click('关闭蜘蛛')
    await open('cash')
    await shot('cash')
    await close()
    await click('导入 Excel ↑')
    await input.setInputFiles(file('phone.xlsx', [labels, ...rows]))
    await click('应用到三个面板')
    await open('traffic')
    await shot('detail')
    await close()
    await click('恢复模拟数据')
    assert.equal(await p.evaluate(() => document.body.scrollWidth), 360)
    assert.deepEqual(errors, [])
    console.log('eight panels, source rows, workbook cases and persistence passed')
  } finally {
    await b.close()
  }
})()
