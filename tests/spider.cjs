const assert = require('node:assert/strict')
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({
    channel: process.env.TEST_CHROME ? 'chrome' : undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
    p.setDefaultTimeout(17000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 90))
    })
    await p.goto((process.env.SITE || 'http://127.0.0.1:15482') + '/#/index')
    const btn = (t) => p.getByRole('button', { name: t, exact: true })
    const click = (t) => btn(t).click()
    const grab = async (n) => {
      await p.waitForFunction((n) => document.querySelectorAll('.caught').length === n, n)
      await click('暂停')
      const contacts = await p.locator('.caught').evaluateAll((els) =>
        els.map((el) => {
          const r = document.createRange()
          r.selectNodeContents(el)
          const word = Array.from(r.getClientRects()).at(-1)
          const frame = el.closest('.arena').getBoundingClientRect()
          const [x, y] = el.dataset.contact.split(',').map(Number)
          return {
            leg: el.dataset.leg,
            name: el.textContent,
            ok:
              x + frame.x >= word.left &&
              x + frame.x <= word.right &&
              y + frame.y >= word.top &&
              y + frame.y <= word.bottom,
          }
        }),
      )
      assert.equal(contacts.length, n)
      assert.equal(new Set(contacts.map((v) => v.leg)).size, n)
      assert(
        contacts.every((v) => v.ok),
        JSON.stringify(contacts),
      )
      await p.waitForTimeout(320)
      assert.equal(await p.locator('.caught').count(), n)
      await click('继续')
      return contacts.map((v) => v.name)
    }
    assert.deepEqual(await grab(3), ['月份', '贷款余额', '新增放款'])
    await p.locator('.silk[d]').first().waitFor({ state: 'attached' })
    await p.locator('.chart .bar').first().waitFor()
    assert.match(await p.locator('.outcome').innerText(), /15 ÷ 31 × 100 ≈ 48%/)
    await p.locator('.chart g[role=button]').first().press('Enter')
    await click('跳过')
    assert.match(await p.locator('.fields').innerText(), /2024-04/)
    await click('核对源记录 ↗')
    await p.locator('dialog[open] .focus').filter({ hasText: '2024-04' }).waitFor()
    await click('下一条')
    await click('蜘蛛追踪此条')
    await p.locator('.fields').filter({ hasText: '2024-05' }).waitFor()
    await p.getByLabel('本地检索').fill('贷款')
    await click('检索 ↗')
    await p.locator('.fields').filter({ hasText: '2024-09' }).waitFor()
    await p.setViewportSize({ width: 375, height: 667 })
    for (const id of [
      'traffic',
      'clients',
      'trades',
      'loans',
      'radar',
      'products',
      'balances',
      'cash',
    ]) {
      await p.locator('[data-open=' + id + ']').click()
      await click('跳过')
      await p.locator('.chart .bar').first().waitFor()
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 375)
    }
    await click('回放')
    await grab(5)
    await click('切换抓取速度')
    await p.getByLabel('本地检索').fill('无此字段')
    await click('检索 ↗')
    await p.getByText('本地八个面板中没有匹配项').waitFor()
    await click('关闭蜘蛛')
    await p.locator('[data-panel=cash]').waitFor()
    assert.deepEqual(errors, [])
    console.log(
      'Simultaneous DOM contacts, source mapping, reversal, pause, search and all eight panels passed',
    )
  } finally {
    await b.close()
  }
})()
