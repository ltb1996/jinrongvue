const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    channel: process.env.TEST_CHROME ? 'chrome' : undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 100))
    })
    p.setDefaultTimeout(20000)
    const target = (s) => p.locator(s)
    const tap = (name) => p.getByRole('button', { name, exact: true }).click()
    const read = () => target('.terminal').innerText()
    await p.goto((process.env.SITE || 'http://127.0.0.1:15488') + '/#/index')
    await p.getByText('跳过开场 →', { exact: true }).click()
    await target('.terminal canvas[data-ready]').waitFor()
    assert.match(await read(), /48.15%/)
    assert.match(await read(), /48.39%/)
    assert.match(await read(), /0.24 个百分点/)
    await tap('单步 ▸')
    await target('.note').filter({ hasText: '已暂停' }).waitFor()
    const contacts = await target('.caught').evaluateAll((ns) =>
      ns.map((n) => [n.textContent, n.dataset.leg, n.dataset.contact]),
    )
    assert(contacts.length >= 2)
    assert.equal(new Set(contacts.map((r) => r[1])).size, contacts.length)
    await p.waitForTimeout(290)
    assert.deepEqual(
      await target('.caught').allTextContents(),
      contacts.map((c) => c[0]),
    )
    await tap('单步 ▸')
    await target('.taken').first().waitFor()
    await tap('结束')
    await target('.sum').last().getByText('15', { exact: true }).click()
    await target('dialog[open] tr.selected').filter({ hasText: '2024-09' }).waitFor()
    await p.keyboard.press('Escape')
    await tap('改数试算 ↗')
    await p.getByLabel('新增放款', { exact: true }).fill('16')
    assert.match(await read(), /51.61%/)
    await p.getByLabel('贷款余额', { exact: true }).fill('0')
    assert.match(await read(), /余额至少/)
    await tap('恢复原始数据 ↺')
    assert.equal(await p.getByLabel('新增放款', { exact: true }).inputValue(), '15')
    await tap('退出实验')
    const box = await target('svg.scope').boundingBox()
    const x = (i) => box.x + 39 + ((box.width - 78) * i) / 5
    await p.mouse.move(x(0), box.y + 55)
    await p.mouse.down()
    await p.mouse.move(x(2), box.y + 66, { steps: 6 })
    await p.mouse.up()
    assert.match(await read(), /41.67%/)
    assert.match(await read(), /46.15%/)
    await target('.probe.touched').waitFor()
    await tap('结束')
    for (const [id, expect] of Object.entries({
      traffic: /峰值/,
      clients: /重叠/,
      trades: /26,563/,
      loans: /48.39%/,
      radar: /生态/,
      products: /479/,
      balances: /差异/,
      cash: /直接给出/,
    })) {
      await target('[data-open=' + id + ']').click()
      await target('.arena canvas[data-ready]').waitFor()
      assert.match(await read(), expect)
      await tap('查看代码')
      const blocks = await target('dialog[open] pre').allTextContents()
      assert.equal(blocks.length, 2)
      assert(
        blocks.every((v) => v.length > 45),
        id + ' source missing',
      )
      await p.keyboard.press('Escape')
      await target('.execute').click()
      await target('.caught').first().waitFor()
      await tap('结束')
      await tap('反查原表')
      await target('dialog[open] tr.selected').waitFor()
      await p.keyboard.press('Escape')
    }
    await p.setViewportSize({ width: 375, height: 667 })
    await target('[data-open=loans]').click()
    await target('.execute').click()
    await target('.taken').first().waitFor()
    await tap('结束')
    assert.equal(await p.evaluate(() => document.body.scrollWidth), 375)
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await p.reload()
    await p.getByText('跳过开场 →', { exact: true }).click()
    for (const [i, word] of [
      '核对行号',
      '辨认字段',
      '读取原值',
      '代入计算',
      '映射图形',
      '课堂模拟',
    ].entries()) {
      await tap(i ? '下一步 ▸' : '单步 ▸')
      await p.waitForTimeout(130)
      assert.match(await target('.note').innerText(), new RegExp(word))
    }
    await target('[data-open=trades]').click()
    await target('.calc button').nth(1).click()
    await target('dialog[open] tr.selected').filter({ hasText: '零售' }).waitFor()
    await p.keyboard.press('Escape')
    assert.deepEqual(errors, [])
    console.log(
      'Loan comparison, contacts, interruption, immutable trial, brush, probe and eight trace routes passed',
    )
  } finally {
    await b.close()
  }
})()
