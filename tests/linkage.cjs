const assert = require('node:assert/strict')
;(async () => {
  const { createServer } = await import('vite')
  const T = await import('three')
  const server = await createServer({
    configFile: false,
    envFile: false,
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { machine } = await server.ssrLoadModule('/src/atlas/spider/machine.ts')
    const { body, feet } = machine(new T.Scene())
    const velocity = new T.Vector3()
    const point = new T.Vector3()
    for (const k of [0.71, 1, 1.65]) {
      body.scale.setScalar(k)
      let supports = 0,
        steps = 0,
        longest = 0
      for (let i = 0; i < 360; i++) {
        const dt = i < 180 ? 1 / 60 : 1 / 30
        const sign = i % 120 < 60 ? 1 : -1
        velocity.set(230 * sign * k, 60 * k * Math.sin(i / 10), 0)
        body.position.addScaledVector(velocity, dt)
        body.position.z = k * 16
        body.rotation.z = -sign * 1.38
        body.updateMatrixWorld(true)
        let fixed = 0
        for (const [j, foot] of feet.entries()) {
          const step = foot.step(
            dt,
            undefined,
            -1,
            (Math.floor(i / 7) + j + Math.floor(j / 4)) % 2 === 0,
            velocity,
            k,
          )
          if (!step.moving) fixed++
          assert(Math.abs(foot.upper.scale.y / k - 36) < 1e-5)
          assert(Math.abs(foot.lower.scale.y / k - 48) < 1e-5)
          longest = Math.max(longest, foot.pad.scale.y / k)
          if (step.moving) steps++
        }
        if (fixed >= 2) supports++
      }
      assert(steps > 360)
      assert(supports >= 270, supports + ' frames with two supporting feet')
      assert(longest < 16, 'excessive claw extension ' + longest)
      point.copy(body.position).add(new T.Vector3(-60 * k, 20 * k, -16 * k))
      let last
      for (let i = 0; i < 40; i++) last = feet[0].step(1 / 60, point, 0, true, velocity.set(0, 0, 0), k)
      assert(last.hit && last.pos.distanceTo(point) < 0.01)
      console.log(
        'scale',
        k,
        'frames with >=2 supports',
        supports,
        'of 360, max claw span',
        longest.toFixed(2),
      )
    }
  } finally {
    await server.close()
  }
})()
