const assert = require('node:assert/strict')
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({
    channel: process.env.TEST_CHROME ? 'chrome' : undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const errors = []
    const p = await b.newPage({ viewport: { width: 1366, height: 810 } })
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(27000)
    const base = process.env.SITE || 'http://127.0.0.1:15482'
    const btn = (name) => p.getByRole('button', { name, exact: true })
    const click = (name) => btn(name).click()
    const search = async (name) => {
      await p.getByLabel('本地检索').fill(name)
      await p.getByLabel('本地检索').press('Enter')
    }
    await p.goto(base + '/#/index?mode=fields')
    await p.getByText('跳过开场 →', { exact: true }).click()
    await search('贷款')
    assert.equal(await p.locator('.transcript p').count(), 3)
    const contact = await p.waitForFunction(() => {
      const active = document.querySelector('.transcript button.caught')
      if (!active) return false
      const style = getComputedStyle(active)
      return [style.color, style.backgroundColor]
    })
    const firstInk = await contact.jsonValue()
    // Read contrast on the first painted contact. A delayed transition from
    // light text to dark ink would leave a bright word on an amber selection.
    const luminance = (css) =>
      css
        .match(/\d+/g)
        .slice(0, 3)
        .map((channel) => {
          const c = Number(channel) / 255
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        })
        .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0)
    const [ink, paper] = firstInk.map(luminance)
    assert((paper + 0.05) / (ink + 0.05) >= 4.5, JSON.stringify(firstInk))
    await p.waitForFunction(() => document.querySelectorAll('.transcript button.caught').length === 3)
    await click('暂停')
    assert.equal(await p.locator('.bar').count(), 0)
    await click('继续')
    const landings = await p.evaluateHandle(() => new Set())
    await p.waitForFunction((seen) => {
      document.querySelectorAll('.landings .arrived').forEach((el) => seen.add(el.dataset.landing))
      return !!document.querySelector('.scanned')
    }, landings)
    const firstLine = await landings.evaluate((seen) => [...seen])
    await landings.dispose()
    assert.deepEqual(firstLine, ['4/0', '4/1', '4/2'])
    assert.match(await p.locator('.outcome').innerText(), /11 ÷ 24 × 100 ≈ 46%/)
    await p.waitForFunction(() => document.querySelectorAll('.transcript p.scanned').length === 1)
    assert.equal(await p.locator('.bar').count(), 2)
    await p.waitForFunction(() => document.querySelectorAll('.transcript p.scanned').length === 3)
    const hits = await p.locator('.transcript p').evaluateAll((rows) =>
      rows.map((row) =>
        [...row.querySelectorAll('.taken')].map((el) => {
          const range = document.createRange()
          range.selectNodeContents(el)
          const r = Array.from(range.getClientRects()).at(-1)
          const f = el.closest('.arena').getBoundingClientRect()
          const [x, y] = el.dataset.contact.split(',').map(Number)
          return {
            word: el.textContent.trim(),
            leg: el.dataset.leg,
            onText: x + f.x >= r.left && x + f.x <= r.right && y + f.y >= r.top && y + f.y <= r.bottom,
          }
        }),
      ),
    )
    for (const [i, h] of hits.entries()) {
      assert.deepEqual(
        h.map((x) => x.word),
        ['2024-0' + (7 + i), '贷款余额', '新增放款'],
      )
      assert.equal(new Set(h.map((x) => x.leg)).size, 3)
      assert(
        h.every((x) => x.onText),
        JSON.stringify(h),
      )
    }
    await p.locator('.chart .bar').nth(11).waitFor()
    assert.match(await p.locator('.outcome').innerText(), /15 ÷ 31 × 100 ≈ 48%/)
    assert.equal(await p.locator('.bar.context').count(), 6)
    assert.equal(await p.locator('.arrived').count(), 0)
    await p.locator('.transcript .term').first().click()
    await click('跳过')
    assert.match(await p.locator('.outcome').innerText(), /贷款余额 24/)
    await p
      .locator('p.current .term')
      .nth(1)
      .click({ modifiers: ['Shift'] })
    await click('跳过')
    assert.match(await p.locator('.outcome').innerText(), /11 ÷ 24 × 100 ≈ 46%/)
    await p.locator('p.current .number').nth(2).click()
    await click('跳过')
    assert.match(await p.locator('.outcome').innerText(), /新增放款 11/)
    await click('查看源记录 4')
    await p.locator('dialog[open] .focus').filter({ hasText: '2024-07' }).waitFor()
    await p.keyboard.press('Escape')
    await search('2024-05')
    await p.locator('.transcript .caught').first().waitFor()
    await search('新增占比')
    await click('跳过')
    assert.equal(await p.locator('.chart .bar').count(), 6)
    assert.equal(await p.locator('.transcript .caught,.silk[d],.arrived').count(), 0)
    await search('31')
    await click('跳过')
    assert.match(await p.locator('.outcome').innerText(), /贷款余额 31/)
    await p.setViewportSize({ width: 375, height: 667 })
    for (const id of ['traffic', 'clients', 'trades', 'radar', 'products', 'balances', 'cash']) {
      await p.locator('[data-open=' + id + ']').click()
      await click('跨行抓取')
      await click('跳过')
      assert.deepEqual(
        await p.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.scrollHeight,
        ]),
        [375, 667],
        id,
      )
    }
    await click('切换抓取速度')
    await click('回放')
    await p.locator('.transcript p.scanned').nth(1).waitFor()
    await p.locator('canvas[data-step="6"]').waitFor()
    assert.equal(await p.locator('.transcript .taken').count(), 10)
    assert.deepEqual(errors, [])
    console.log(
      'Inline capture checked across rows, per-row chart updates, Shift selection, interruption, source and narrow-screen wrapping',
    )
  } finally {
    await b.close()
  }
})()
