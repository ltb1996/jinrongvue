const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ channel: process.env.TEST_CHROME ? 'chrome' : undefined })
  try {
    const errors = []
    const p = await b.newPage({ reducedMotion: 'reduce' })
    p.setDefaultTimeout(8000)
    p.on('pageerror', (e) => errors.push(e.message))
    const go = (path) =>
      p.goto((process.env.SITE || 'http://127.0.0.1:15482') + '/#/' + path, {
        waitUntil: 'domcontentloaded',
      })
    const dialog = p.locator('dialog[open]')
    let count = 0
    async function inspect(scope) {
      await p.evaluate(() => document.fonts.ready)
      await p.waitForTimeout(55)
      const bad = await p.locator(scope).evaluateAll((roots) =>
        roots
          .flatMap((root) => [root, ...root.querySelectorAll('*')])
          .filter((el) => {
            if (!(el instanceof HTMLElement) || !el.clientWidth) return false
            if (el.scrollWidth > el.clientWidth + 1) return true
            // Ignore natural document flow. A clipped panel or a scrollable
            // reading dialog can conceal a diagram or the page controls.
            return (
              el.clientHeight > 0 &&
              el.scrollHeight > el.clientHeight + 2 &&
              (el instanceof HTMLDialogElement ||
                ['hidden', 'clip'].includes(getComputedStyle(el).overflowY))
            )
          })
          .map((el) => [
            el.tagName,
            el.className,
            el.scrollWidth,
            el.clientWidth,
            el.scrollHeight,
            el.clientHeight,
          ]),
      )
      // SVG text scroll metrics describe the glyph run. Compare transformed
      // bounds with the outer viewport to catch actual clipping instead.
      const clipped = await p.locator(scope + ' svg text').evaluateAll((nodes) =>
        nodes.flatMap((t) => {
          const r = t.getBoundingClientRect(),
            s = t.ownerSVGElement.getBoundingClientRect()
          return r.width &&
            (r.left < s.left - 1 ||
              r.right > s.right + 1 ||
              r.top < s.top - 1 ||
              r.bottom > s.bottom + 1)
            ? [[t.textContent, r.top - s.top, r.bottom - s.bottom, r.right - s.right]]
            : []
        }),
      )
      if (clipped.length) errors.push([p.viewportSize().width, p.url(), clipped.slice(0, 3)])
      if (bad.length) errors.push([p.viewportSize().width, p.url(), bad.slice(0, 3)])
      count++
    }
    for (const [width, height] of [
      [375, 667],
      [1280, 720],
    ]) {
      await p.setViewportSize({ width, height })
      await go('projectindex')
      if (width === 375) await p.getByText('跳过开场 →', { exact: true }).click()
      await p.getByText(/阅读全文/).click()
      for (let i = 0; i < 8; i++) {
        await inspect('dialog[open]')
        if (i < 7) await dialog.locator('.cta').click()
      }
      await p.keyboard.press('Escape')
      for (let i = 1; i <= 5; i++) {
        await go('teachvue/' + i)
        await p.getByRole('button', { name: '课文与资料' }).click()
        await dialog.locator('.plate .run').click()
        await inspect('dialog[open]')
        await dialog.getByText(/查看原理/).click()
        await inspect('dialog[open]')
        await p.keyboard.press('Escape')
        await go('lab/' + i + '?step=2')
        await p.locator('.topics').waitFor()
        for (const button of await p.locator('.topics button').all()) {
          await button.click()
          await inspect('.part')
          await p.getByText('图文研读 ↗').click()
          await dialog.locator('.run').click()
          await inspect('dialog[open]')
          await dialog.getByText('下一页', { exact: true }).click()
          await inspect('dialog[open]')
          await p.keyboard.press('Escape')
        }
      }
    }
    assert.deepEqual(errors, [])
    console.log(count, 'course, chapter and lab layouts checked inside dialogs, diagrams and controls')
  } finally {
    await b.close()
  }
})()
