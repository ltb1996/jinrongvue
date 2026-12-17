const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const url = (process.env.SITE || 'http://127.0.0.1:15482') + '/#/projectindex'
  for (const simple of [false, true]) {
    const b = await chromium.launch({
      channel: process.env.TEST_CHROME ? 'chrome' : undefined,
      args: simple ? ['--disable-webgl'] : ['--enable-unsafe-swiftshader'],
    })
    try {
      const p = await b.newPage({
        viewport: simple ? { width: 375, height: 667 } : { width: 1366, height: 768 },
        reducedMotion: simple ? 'reduce' : 'no-preference',
      })
      p.setDefaultTimeout(8500)
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('request', (req) => {
        if (req.url().includes('/polar/')) errors.push('Retired artwork requested')
      })
      await p.goto(url)
      await p.getByText('跳过开场 →', { exact: true }).click()
      const chapter = (i) => p.locator('.chapters button').nth(i).click()
      const act = () => p.locator('.interact button').click()
      const stat = () => p.locator('.stat').innerText()
      const ready = () => p.locator(simple ? '.plan' : 'canvas[data-ready=true]').waitFor()
      await ready()
      assert.match(await stat(), /13 ÷ 27/)
      await act()
      assert.match(await stat(), /15 ÷ 31/)
      for (let i of [2, 3, 1]) await chapter(i)
      await act()
      await ready()
      assert.match(await stat(), /48.15%.*48.39%/)
      await chapter(2)
      await act()
      assert.match(await stat(), /3 \/ 8/)
      assert.deepEqual(await p.locator('figcaption .red').allTextContents(), ['流量', '余额', '经营'])
      await chapter(3)
      await act()
      assert.match(await stat(), /15 ÷ 40 = 37.5%/)
      await chapter(0)
      await ready()
      assert.match(await stat(), /15 ÷ 31/)
      assert.equal(
        await p.evaluate(() =>
          Math.max(
            document.documentElement.scrollHeight - innerHeight,
            document.documentElement.scrollWidth - innerWidth,
          ),
        ),
        0,
      )
      assert.deepEqual(errors, [])
      console.log(
        simple
          ? '2D chapters and mobile layout passed'
          : '3D chapters, interruption, precision, source mapping and scale passed',
      )
    } finally {
      await b.close()
    }
  }
})()
