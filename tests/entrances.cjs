const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const root = (process.env.SITE || 'http://127.0.0.1:15483') + '/'
;(async () => {
  const browser = await chromium.launch({ channel: process.env.TEST_CHROME ? 'chrome' : undefined })
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 810 }, reducedMotion: 'reduce' })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    // Verify the content requested from the clipboard without replacing the operator's clipboard.
    await p.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          async writeText(text) {
            if (window.deny) throw Error('denied')
            window.requested = text
          },
        },
      })
    })
    await p.goto(root + 'exhibit.html')
    await p.locator('#settings').click()
    const inputs = p.locator('#links input')
    const links = await inputs.evaluateAll((nodes) => nodes.map((n) => n.value))
    assert.equal(new Set(links).size, 6)
    for (const [i, link] of links.entries()) {
      const btn = p.locator('#links button').nth(i)
      await btn.click()
      await btn.filter({ hasText: '已复制' }).waitFor()
      assert.equal(await p.evaluate(() => window.requested), link)
    }
    await p.evaluate(() => (window.deny = true))
    await p.locator('#links button').first().click()
    await p.getByText('按 Ctrl+C').waitFor()
    assert.ok(await inputs.first().evaluate((e) => e.selectionEnd === e.value.length && !e.selectionStart))
    await p.keyboard.press('Escape')
    for (const [i, link] of links.entries()) {
      await p.locator('nav button').nth(i).click()
      await p.waitForFunction((url) => document.querySelector('iframe').src === url, link)
      await p.frameLocator('iframe').locator('.exhibit main').first().waitFor()
      assert.equal(await p.locator('#solo').getAttribute('href'), link)
      assert.equal(p.frames()[1].url(), link)
    }
    await p.goto(root + '#/screen')
    const nav = p.locator('nav[aria-label="主导航"]')
    const urls = ['projectindex', 'knowledge', 'basicoperate', 'index', 'screen']
    for (const [i, url] of urls.entries()) {
      await nav.locator('a').nth(i).click()
      await p.waitForURL(root + '#/' + url)
      await nav.locator('a.active').nth(0).waitFor()
      assert.deepEqual(await nav.locator('a.active').allTextContents(), [
        ['项目介绍', '核心技术', '技术实操', '项目成果', '综合大屏'][i],
      ])
      assert.equal(await nav.locator('a').count(), 5)
      assert.equal(await p.locator('.opening').count(), 0)
    }
    assert.equal(await p.locator('[data-wall]').count(), 8)
    if (process.env.SHOTS) {
      await p.emulateMedia({ reducedMotion: 'no-preference' })
      await nav.getByRole('link', { name: '项目成果' }).click()
      await p.locator('.terminal canvas[data-ready], .terminal .static-face').first().waitFor()
      await p.waitForTimeout(850)
      await p.screenshot({ path: path.join(process.env.SHOTS, '五项导航.jpg'), quality: 88 })
    }
    assert.deepEqual(errors, [])
    console.log('5 main routes, correct active states, 6 review tabs, copy requests and fallback passed')
  } finally {
    await browser.close()
  }
})()
