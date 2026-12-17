const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
;(async () => {
  const browser = await chromium.launch({ channel: process.env.TEST_CHROME ? 'chrome' : undefined })
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 840 }, acceptDownloads: true })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(12000)
    const button = (name) => p.getByRole('button', { name, exact: true })
    const click = (name) => button(name).click()
    const step = (n) => p.locator('nav[aria-label="实验步骤"] button').nth(n).click()
    const goto = (path) => p.goto((process.env.SITE || 'http://127.0.0.1:15482') + '/#/' + path)
    const check = async () => {
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      for (const b of await p.locator('footer button').all()) {
        const rect = await b.boundingBox()
        assert(
          rect.x >= 0 &&
            rect.x + rect.width <= p.viewportSize().width &&
            rect.y + rect.height <= p.viewportSize().height,
        )
      }
    }
    const score = async (n) => {
      await click('查看得分')
      await p.locator('dialog[open]').waitFor()
      assert.equal(await p.locator('.ring b').textContent(), String(n))
      await p.keyboard.press('Escape')
    }
    const papers = []
    await goto('lab/5?step=4')
    await p.getByText('跳过开场 →', { exact: true }).click()
    await score(50)
    await goto('lab/1')
    for (let id = 1; id <= 5; id++) {
      await p.locator('.part').first().waitFor()
      await check()
      await click('下一步')
      const topics = p.locator('.topics button')
      await topics.first().waitFor()
      assert.equal(await topics.count(), id === 1 ? 5 : 3)
      for (const topic of await topics.all()) {
        await topic.click()
        await click('图文研读 ↗')
        await p.locator('.part dialog[open] .plate .run').waitFor()
        await p.locator('.part dialog[open] .rim').filter({hasText:'下一页'}).click()
        assert.match(await p.locator('.part dialog[open] .sub').innerText(),/课件原文/)
        await p.keyboard.press('Escape')
      }
      await click('下一步')
      if (id === 2) await p.setViewportSize({ width: 390, height: 844 })
      if (id === 4) await p.setViewportSize({ width: 820, height: 960 })
      await check()
      await click('运行示例')
      await p.locator('.preview,[role=alert]').first().waitFor()
      assert.equal(await p.locator('[role=alert]').count(), 0, await p.locator('.result').innerText())
      const param = p.locator('.result input[type=text]').first()
      if (id === 1) {
        await p.getByLabel('新消息').fill('课堂练习')
        await click('更新消息')
        assert.match(await p.locator('.preview').innerText(), /课堂练习/)
      }
      if (id === 2) {
        assert.match(await p.locator('.preview').innerText(), /猕猴桃/)
        for (const [src, expected, fail] of [
          ['console.log(3*9,typeof fetch, typeof document)', '27 undefined undefined'],
          ['const x =', '', true],
          ['while(true){}', '超时', true],
          ['const x=1', '没有控制台'],
          ['console.log(42)', '42'],
        ]) {
          await p.locator('textarea').fill(src)
          await click('运行示例')
          const out = p.locator(fail ? '[role=alert]' : '.preview')
          await out.waitFor()
          const msg = await out.innerText()
          assert(msg.length > 0 && msg.includes(expected), msg)
        }
      }
      if (id === 3) {
        await p.locator('.preview svg').waitFor()
        await param.fill('1,2')
        await click('运行示例')
        await p.locator('[role=alert]').waitFor()
        await param.fill('7,6,5,4,3,2,1')
        await click('运行示例')
        await p.locator('.preview svg').waitFor()
        assert.match(await p.locator('.preview').innerText(), /7 · 6/)
      }
      if (id === 4) {
        await param.fill('60-60')
        await click('运行示例')
        assert.match(await p.locator('.preview').innerText(), /"age": 60/)
      }
      if (id === 5) {
        await param.fill('123')
        await click('运行示例')
        assert.match(await p.locator('.preview').innerText(), /ID=123/)
        await p.getByRole('checkbox').check()
        await click('运行示例')
        await p.locator('[role=alert]').filter({ hasText: '404' }).waitFor()
      }
      await step(3)
      await check()
      const questions = p.locator('fieldset')
      await questions.first().waitFor()
      assert.equal(await questions.count(), 5)
      for (const [i, q] of (await questions.all()).entries()) {
        await p.locator('.rail button').nth(i).click()
        await q.locator('input').first().check()
      }
      const dl = p.waitForEvent('download')
      await p.getByText('导出本课习题').click()
      const [paper] = JSON.parse(await fs.readFile(await (await dl).path(), 'utf8'))
      papers.push(paper)
      const original = 'docs/usy-research/p0/downloads/wide-' + id + '-answered.json'
      if (require('node:fs').existsSync(original))
        assert.deepEqual(paper, JSON.parse(await fs.readFile(original, 'utf8'))[0])
      console.log('tested', paper.实验名称)
      if (id < 5) await click('下一课')
    }
    await score(58)
    await click('提交全部')
    await score(58)
    await click('重新作答本课')
    await score(52)
    for (let i = 4; i >= 0; i--) {
      if (i !== 4) {
        await step(0)
        await click('上一课习题')
      }
      for (const [n, q] of papers[i].习题.entries()) {
        await p.locator('.rail button').nth(n).click()
        await p.locator('fieldset').nth(n).locator('input').nth('ABCD'.indexOf(q.正确答案)).check()
      }
    }
    for (let i = 1; i <= 4; i++) {
      await click('下一课')
      await step(3)
    }
    await score(100)
    await click('提交全部')
    await score(100)
    await p.reload()
    await p.getByText('跳过开场 →', { exact: true }).click()
    await score(50)
    assert.deepEqual(errors, [])
    console.log('5 experiments, exports and scoring passed')
  } finally {
    await browser.close()
  }
})()
