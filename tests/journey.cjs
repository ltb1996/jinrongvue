const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const url = process.env.SITE || 'http://127.0.0.1:15482'
;(async () => {
  const browser = await chromium.launch({
    channel: process.env.TEST_CHROME ? 'chrome' : undefined,
    proxy: process.env.TEST_PROXY
      ? { server: process.env.TEST_PROXY, bypass: '127.0.0.1,localhost' }
      : undefined,
  })
  try {
    const errors = []
    for (const width of [1440, 820, 390]) {
      const p = await browser.newPage({
        viewport: { width, height: width === 820 ? 1024 : 844 },
        hasTouch: width !== 1440,
        isMobile: width === 390,
        reducedMotion: width === 820 ? 'reduce' : 'no-preference',
        deviceScaleFactor: 0.52,
      })
      p.setDefaultTimeout(14000)
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('response', (r) => {
        if (r.status() >= 400) errors.push([r.status(), r.url().split('?')[0]])
      })
      const goto = (r) => p.goto(url + '/#/' + r, { waitUntil: 'domcontentloaded' })
      const check = async (name) => {
        await p.locator('main').waitFor()
        await p.waitForTimeout(200)
        const issues = await p.evaluate(() => {
          const items = Array.from(
            document.querySelectorAll('button,input,nav a,main a,select,textarea,video'),
          ).filter((n) => n.getBoundingClientRect().width && !n.closest('.scroll'))
          return [
            document.body.scrollWidth - innerWidth,
            ...items
              .filter((n) => {
                const r = n.getBoundingClientRect()
                return r.x < -0.5 || r.right > innerWidth + 0.5
              })
              .map((n) => n.textContent.slice(0, 18)),
          ]
        })
        assert.deepEqual(issues, [0], name + ' ' + width + ' ' + JSON.stringify(issues))
        if (process.env.SHOTS && (width !== 820 || name === 'dashboard'))
          await p.screenshot({ path: process.env.SHOTS + '/' + name + width + '.jpg', quality: 77 })
      }
      const text = (s) => p.getByText(s, { exact: true })
      const key = (k) => p.keyboard.press(k)
      await goto('')
      await text('跳过开场 →').click()
      await p.locator('#username').waitFor()
      await check('entry')
      await key('Tab')
      assert.equal(await p.evaluate(() => document.activeElement.tagName), 'BUTTON')
      if (width === 1440) {
        await text('暂停动效').click()
        await p.waitForTimeout(150)
        const frame = () => p.locator('canvas').evaluate((c) => c.toDataURL().slice(-14000))
        const frozen = await frame()
        await p.waitForTimeout(240)
        assert.equal(frozen === (await frame()), true)
        await text('继续动效').click()
        await p.waitForTimeout(360)
        assert.notEqual(frozen === (await frame()), true)
      }
      await p.locator('footer button').first().click()
      await p.waitForFunction(() => document.querySelector('video')?.currentTime > 0)
      await key('Escape')
      await p.locator('#username').focus()
      await key('Tab')
      assert.equal(await p.evaluate(() => document.activeElement.id), 'password')
      await p.locator('form button').click()
      assert(await p.locator('input:invalid').count())
      await p.locator('#username').fill('invalid-class-demo')
      await p.locator('#password').fill('incorrect-form-test')
      await key('Enter')
      await p.locator('.desk [role=alert]').filter({ hasText: /./ }).waitFor()
      await text('忘记密码？').click()
      await p.getByText(/未接入账户找回/).waitFor()
      await text('用户注册').click()
      await p.locator('#confirm').waitFor()
      await check('register')
      await p.locator('#username').fill('invalid-class-demo')
      await p.locator('#password').fill('incorrect-form-test')
      await p.locator('#confirm').fill('different')
      await key('Enter')
      await p.locator('.desk [role=alert]').filter({ hasText: /./ }).waitFor()
      await p.locator('a[href="#/projectindex"]').click()
      const ch = p.locator('.chapters button')
      await ch.first().waitFor()
      assert.equal(await p.locator('.el-message,[role=alert]').count(), 0)
      if (width === 390) {
        const client = await p.context().newCDPSession(p)
        for (const [name, x] of [
          ['touchStart', 330],
          ['touchMove', 200],
          ['touchMove', 110],
          ['touchEnd', 0],
        ]) {
          await client.send('Input.dispatchTouchEvent', {
            type: name,
            touchPoints: x ? [{ x, y: 220 }] : [],
          })
        }
        await p.waitForURL(/chapter=2/)
      }
      for (let i = 0; i < 4; i++) {
        await ch.nth(i).click()
        await p.waitForTimeout(width === 820 ? 30 : 1200)
        await check('chapter' + i)
        await p.getByText(/阅读全文/).click()
        const diagram = p.locator('dialog[open] .plate')
        await diagram.waitFor()
        await p.locator('dialog[open] .cta').click()
        assert.match(await p.locator('#chapter').innerText(), /2 \/ 2/)
        await diagram.locator('button').first().click()
        await key('Escape')
      }
      await text('探索五项技术').click()
      for (let i = 4; i >= 0; i--) {
        const dot = p.locator('.map button').nth(i)
        await dot.focus()
        await key('Enter')
        assert.equal(await dot.getAttribute('aria-pressed'), 'true')
      }
      await check('nodes')
      await p.locator('.trace').click()
      await p.locator('dialog[open] select').selectOption({ label: '2024-09' })
      for (let i = 0; i < 5; i++) {
        if (i) await text('下一步').click()
        if (i === 1) await p.getByText(/200 OK/).waitFor()
        if (i >= 2) assert.match(await p.locator('.readout').innerText(), /48%/)
        if (i === 4) await p.locator('.canvas svg').waitFor()
        if (i === 0 || i === 4) await check('trace' + i)
      }
      await key('Escape')
      await text('观看课程').click()
      for (let i = 0; i < 5; i++) {
        await p.locator('aside nav a').nth(i).click()
        await p.waitForURL('**/#/teachvue/' + (i + 1))
        await p.locator('video').evaluate((v) => {
          v.muted = true
          return v.play()
        })
        await p.waitForFunction(() => document.querySelector('video').currentTime > 0.14)
        await p.locator('video').evaluate((v) => v.pause())
        await p.locator('select').selectOption({ label: '1.5×' })
        assert.equal(await p.locator('video').evaluate((v) => v.playbackRate), 1.5)
        if (i === 0 || width === 1440) await check('course' + i)
      }
      await p.locator('aside a.rim').click()
      await check('door')
      await text('考核说明').click()
      await p.locator('input[type=range]').focus()
      await key('Home')
      assert.equal(await p.locator('.ring b').textContent(), '50')
      await check('rules')
      await text('进入实验目录').click()
      await check('list')
      for (let i = 0; i < 5; i++) {
        await goto('lab/' + (i + 1))
        await text('图文研读 ↗').click()
        await p.locator('.part dialog[open] .plate .run').waitFor()
        await p.locator('.part dialog[open] .rim').filter({hasText:'下一页'}).click()
        assert.match(await p.locator('.part dialog[open] .sub').innerText(),/课件原文/)
        await key('Escape')
        for (let n = 0; n < 4; n++) {
          const step = p.locator('nav[aria-label="实验步骤"] button').nth(n)
          await step.click()
          await p
            .locator('nav[aria-label="实验步骤"] button[aria-current=step]')
            .filter({ hasText: ['技术介绍', '技术理论', '技术实现', '技术习题'][n] })
            .waitFor()
          if (n === 2) {
            await text('运行示例').click()
            await p.locator('.preview').waitFor()
          }
          await check('lab' + i + 'step' + n)
        }
      }
      await text('查看项目成果').click()
      await p.locator('.spider .chart').waitFor()
      await text('关闭蜘蛛').click()
      await p.locator('[data-open=traffic]').click()
      await p.locator('[data-panel=traffic] svg').waitFor()
      await check('dashboard')
      await goto('teachvue/99')
      await p.waitForURL('**/#/teachvue/1')
      await goto('lab/99')
      await p.waitForURL('**/#/basicoperate')
      await p.close()
      console.log(width, 'passed, including videos, steps and invalid IDs')
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})()
