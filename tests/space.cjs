const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const base = process.env.SITE || 'http://127.0.0.1:15482'
const viewport = { width: 1280, height: 760 }
const opts = process.env.TEST_CHROME ? { channel: 'chrome' } : {}
async function audit(browser) {
  const p = await browser.newPage({ viewport })
  p.setDefaultTimeout(16000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error' || /duplicate view-transition-name/i.test(e.text()))
      errors.push(e.text().slice(0, 110))
  })
  const goto = async (path) => {
    await p.goto(base + '/#/' + path, { waitUntil: 'domcontentloaded' })
    await p.locator('main').waitFor()
  }
  const text = (s) => p.getByText(s, { exact: true }).first()
  const tap = async (s) => text(s).click()
  const ready = () => p.locator('.specimen canvas[data-ready=true]').waitFor()
  const result = async (match) => {
    await p.locator('output').filter({ hasText: match }).waitFor()
    assert.match(await p.locator('output').innerText(), match)
  }
  const lab = async (n) => {
    await goto('lab/' + n + '?step=2')
    await p.locator('.topics button').first().waitFor()
    if (n === 3) await ready()
    else await p.locator('.plate .run').first().waitFor()
  }
  const client = await p.context().newCDPSession(p)
  let tones = 0
  await client.send('WebAudio.enable')
  client.on('WebAudio.audioNodeCreated', ({ node }) => {
    if (node.nodeType === 'Oscillator') tones++
  })
  await goto('login')
  await p.locator('.opening canvas[data-ready=true]').waitFor()
  await text('♫ 声音开').waitFor()
  await tap('♫ 声音开')
  await tap('♫ 声音关')
  await p.mouse.move(181, 320)
  await p.mouse.down()
  await p.mouse.move(800, 330, { steps: 15 })
  await p.mouse.move(210, 340, { steps: 9 })
  await p.mouse.up()
  assert.match(p.url(), /login/)
  // Complete a counter-clockwise loop, then keep drawing past the join.
  await p.mouse.move(608, 168)
  await p.mouse.down()
  for (let i = 1; i <= 32; i++) {
    const a = (i * Math.PI) / 16
    await p.mouse.move(608 - 154 * Math.sin(a), 355 - 187 * Math.cos(a))
  }
  await p.locator('.opening canvas[data-enclosed=true]').waitFor()
  await p.mouse.move(125, 630, { steps: 6 })
  await p.locator('.opening canvas[data-enclosed=false]').waitFor()
  await p.mouse.up()
  assert.match(p.url(), /login/)
  await p.mouse.move(608, 168)
  await p.mouse.down()
  for (let i = 1; i <= 48; i++) {
    const a = (i * Math.PI) / 24
    await p.mouse.move(608 + 154 * Math.sin(a), 355 - 187 * Math.cos(a))
  }
  await p.locator('.opening canvas[data-enclosed=true]').waitFor()
  assert.match(p.url(), /login/)
  await p.mouse.up()
  await p.waitForURL(/projectindex/)
  await p.locator('.story canvas[data-ready], .story .plan').waitFor()
  assert(tones >= 6, 'sound should follow gesture')
  for (const n of [3, 0, 2, 1]) await p.locator('.chapters button').nth(n).click()
  await p.waitForURL(/chapter=2/)
  await goto('login')
  await p.locator('#username').waitFor()
  assert.equal(await p.locator('.opening').count(), 0)
  await goto('basicoperate')
  await text('考核说明').waitFor()
  // Focus as soon as the new control is mounted, before the route's first frame.
  await p.evaluate(() => {
    const observer = new MutationObserver(() => {
      const range = document.querySelector('input[type=range]')
      if (range) {
        observer.disconnect()
        range.focus()
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })
  })
  await tap('考核说明')
  await p.locator('.ring b').waitFor()
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  await p.keyboard.press('Home')
  assert.equal(await p.locator('.ring b').textContent(), '50')
  await lab(3)
  await p.waitForTimeout(1650)
  // Target the gold Friday marker on the front plate, then pull it upward.
  const r = await p.locator('.specimen canvas').boundingBox()
  const x = r.x + r.width * 0.743,
    y = r.y + r.height * 0.573
  await p.mouse.move(x, y)
  await p.locator('.tip').filter({ hasText: '135' }).waitFor()
  await p.mouse.down()
  await p.mouse.move(x, y - 50, { steps: 10 })
  await p.mouse.up()
  const val = Number(await p.locator('.range input').inputValue())
  assert(val > 225 && val < 275, '3D picking must change Friday')
  await result(new RegExp('周五.*' + val))
  await tap('撤销')
  await result(/周五.*135/)
  assert(await text('撤销').isDisabled(), 'a drag should add only one undo entry')
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x, y - 50, { steps: 12 })
  await p.mouse.up()
  await result(new RegExp('周五.*' + val))
  await tap('换 Canvas')
  await p.locator('.plot canvas').waitFor()
  await tap('布局算法')
  await tap('量程 600')
  await result(/600/)
  await tap('撤销')
  await result(/300/)
  await tap('合拢')
  await tap('拆开')
  await tap('大图')
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('.expanded').count(), 0)
  await tap('技术实现')
  assert.equal((await p.locator('.result input').first().inputValue()).split(',').map(Number)[4], val)
  await tap('运行示例')
  await p.locator('.preview svg').waitFor()
  await lab(1)
  await tap('立体拆解')
  await ready()
  await tap('交互图解')
  await tap('断开 B')
  await tap('写入 +1')
  await result(/A = 16.*B = 15/)
  await tap('绑定 B')
  await result(/B = 16/)
  await tap('指令系统')
  await tap('隐藏 B')
  await result(/无实例/)
  await tap('改用 v-show')
  await result(/实例保留/)
  await lab(2)
  for (const line of ['A', 'A B', 'A B C', 'A B C D']) {
    await tap('执行一步')
    await result(new RegExp(line + '$'))
  }
  await tap('原型链')
  await tap('写入自身属性')
  await tap('改变原型值')
  await result(/= 8/)
  await tap('删除自身属性')
  await result(/= 16/)
  await tap('闭包')
  await tap('调用计数器')
  await result(/n = 1/)
  await lab(4)
  await tap('固定为 18')
  await tap('生成三条')
  await p
    .locator('output')
    .filter({ hasText: /18\s+18\s+18/ })
    .waitFor()
  await tap('请求拦截')
  await tap('改为 /other')
  await tap('匹配路径')
  await result(/未命中/)
  await lab(5)
  await tap('模拟 404')
  await tap('发送 GET')
  await p.locator('output').filter({ hasText: '拒绝 404' }).waitFor()
  await tap('修复并重试')
  await result(/成功 200/)
  await tap('拦截器链')
  await tap('去掉标识')
  await tap('发送 GET')
  await result(/拒绝 403/)
  await goto('knowledge')
  await p.locator('.trace').click()
  await p.locator('dialog[open] select').selectOption({ label: '2024-09' })
  await tap('立体对照 ↗')
  await ready()
  await tap('拆开')
  assert.match(await p.locator('.readout').innerText(), /31.*15.*48%/)
  await tap('下一步')
  await p.getByText(/200 OK/).waitFor()
  await p.keyboard.press('Escape')
  await p.close()
  assert.deepEqual(errors, [])
  console.log('entry, audio, reversal, picking, six interactive models and experiment continuity passed')
}
async function fallback() {
  const b = await chromium.launch({ ...opts, args: ['--disable-webgl'] })
  try {
    const p = await b.newPage({
      viewport: { width: 375, height: 667 },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    await p.goto(base + '/#/login?replay=1')
    await p.locator('.opening .surface[data-ready="2d"]').waitFor()
    const client = await p.context().newCDPSession(p)
    const touch = async (type, i = 0) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd' || type === 'touchCancel'
            ? []
            : [{ x: 188 + 103 * Math.sin(i), y: 306 + 102 * Math.cos(i) }],
      })
    await touch('touchStart')
    for (let i = 1; i <= 16; i++) await touch('touchMove', i * 0.39)
    await touch('touchCancel')
    assert.match(p.url(), /login/)
    await touch('touchStart')
    for (let i = 1; i <= 48; i++) await touch('touchMove', Math.PI * 2 * (i / 48) ** 1.8)
    await touch('touchEnd')
    await p.waitForURL(/projectindex/)
    await p.goto(base + '/#/lab/3?step=2')
    await p.locator('.flat button').last().click()
    await p.locator('.actions').getByText('量程 600', { exact: true }).click()
    assert.match(await p.locator('output').innerText(), /600/)
    await p.getByText('看实图', { exact: true }).click()
    await p.locator('.plot svg').waitFor()
    await p.getByText('图文研读 ↗', { exact: true }).click()
    await p.locator('dialog[open] .curve').waitFor()
    console.log('WebGL disabled: changing range, live chart and source material passed')
  } finally {
    await b.close()
  }
}
;(async () => {
  const b = await chromium.launch({ ...opts, args: ['--enable-unsafe-swiftshader'] })
  try {
    await audit(b)
  } finally {
    await b.close()
  }
  await fallback()
})()
