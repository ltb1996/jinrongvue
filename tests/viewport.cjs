const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const sizes = [
  [1366, 768],
  [1280, 720],
  [820, 1024],
  [390, 844],
  [375, 667],
  [360, 800],
]
;(async () => {
  const b = await chromium.launch({
    channel: process.env.TEST_CHROME ? 'chrome' : undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } })
    const misses = [],
      errors = []
    let checks = 0
    p.on('pageerror', (e) => errors.push(e.message))
    const route = async (name) => {
      await p.goto((process.env.SITE || 'http://127.0.0.1:15482') + '/#/' + name, {
        waitUntil: 'domcontentloaded',
      })
      await p.locator('main').waitFor()
      await p.waitForTimeout(250)
    }
    const check = async (label) => {
      for (const [width, height] of sizes) {
        await p.setViewportSize({ width, height })
        const delta = await p.evaluate(async () => {
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
          return [
            document.documentElement.scrollWidth - innerWidth,
            document.documentElement.scrollHeight - innerHeight,
          ]
        })
        checks++
        if (Math.max(...delta) > 1) misses.push([label, width, ...delta])
      }
    }
    await route('login')
    await check('opening')
    await p.getByText('跳过开场 →', { exact: true }).click()
    await check('login')
    for (const name of [
      'register',
      'projectindex',
      'knowledge',
      'teachvue/2',
      'basicoperate',
      'basicoperate/kaohe',
      'basicoperate/shoppage',
      'index',
    ]) {
      await route(name)
      await check(name)
    }
    await p.getByText('关闭蜘蛛', { exact: true }).click()
    await p.locator('[data-open=traffic]').click()
    await check('precise')
    for (const name of ['clients', 'trades', 'loans', 'radar', 'products', 'balances', 'cash']) {
      await p.locator('[data-open=' + name + ']').click()
      await check(name)
    }
    for (let i = 1; i <= 5; i++) {
      await route('lab/' + i)
      await p.locator('.part').waitFor()
      await check(i + ' intro')
      const step = (n) => p.locator('nav[aria-label="实验步骤"] button').nth(n).click()
      await step(1)
      const topics = p.locator('.topics button')
      await topics.first().waitFor()
      for (const topic of await topics.all()) {
        await topic.click()
        await check(i + ' ' + (await topic.innerText()))
      }
      await step(2)
      await p.locator('.result .cta').click()
      await p.locator('.preview').waitFor()
      await check(i + ' run')
      await step(3)
      await p.locator('fieldset').first().waitFor()
      for (const [j, btn] of (await p.locator('.rail button').all()).entries()) {
        await btn.click()
        await check(i + ' question ' + (j + 1))
      }
    }
    console.log(
      checks,
      'viewport checks, overflow [scene, width, horizontal, vertical]',
      JSON.stringify(misses),
    )
    assert.deepEqual(errors, [])
    assert.equal(misses.length, 0)
  } finally {
    await b.close()
  }
})()
