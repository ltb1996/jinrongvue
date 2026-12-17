import { nextTick } from 'vue'
import type { Router } from 'vue-router'
interface Passage {
  skipTransition: () => void
  finished: Promise<void>
  ready: Promise<void>
}
interface Surface {
  startViewTransition?: (render: () => Promise<void>) => Passage
}

// Resolve route guards only once the old scene has been captured. Never queue
// clicks behind a transition: a new navigation releases both pending promises.
export function passages(router: Router) {
  const doc: Surface = document as Surface
  if (!doc.startViewTransition) return
  const root = document.documentElement
  let last = 0,
    stop = () => {}
  window.addEventListener(
    'pointerdown',
    (e) => {
      stop()
      last = performance.now()
      root.style.setProperty('--contact-x', e.clientX + 'px')
      root.style.setProperty('--contact-y', e.clientY + 'px')
    },
    true,
  )
  window.addEventListener(
    'keydown',
    () => {
      stop()
      last = 0
    },
    true,
  )
  router.beforeResolve((to, from) => {
    stop()
    if (!from.name || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (to.path === from.path && (to.name !== 'lab' || to.query.step === from.query.step)) return
    // The first two lab steps already share a live camera and state.
    if (
      to.path === from.path &&
      to.name === 'lab' &&
      Number(to.query.step || 1) <= 2 &&
      Number(from.query.step || 1) <= 2
    )
      return
    // The reveal has already opened on the first chapter photograph.
    if (document.querySelector('.opening[data-flight="true"] canvas[data-ready]')) return
    const ink = !!document.querySelector('.opening')
    if (!ink && (!last || performance.now() - last > 1200)) return
    last = 0
    const depth = [
      'login',
      'register',
      'projectindex',
      'knowledge',
      'teachvue',
      'basicoperate',
      'shoppage',
      'kaohe',
      'lab',
      'index',
      'screen',
    ]
    const change =
      to.name === from.name
        ? Number(to.params.id) - Number(from.params.id) ||
          Number(to.query.step || 1) - Number(from.query.step || 1)
        : depth.indexOf(String(to.name)) - depth.indexOf(String(from.name))
    root.dataset.passage = ink ? 'ink' : change < 0 ? 'back' : to.name === 'lab' ? 'fold' : 'through'
    return new Promise<void>((resolve) => {
      let done = () => {}
      const ready = new Promise<void>((r) => {
        done = r
      })
      const off = router.afterEach((target) => {
        if (target === to) void nextTick(done)
      })
      const release = () => {
        off()
        resolve()
        done()
      }
      const tx = doc.startViewTransition!(async () => {
        resolve()
        await ready
      })
      void tx.ready.catch(() => release())
      const timer = setTimeout(release, 480)
      const cancel = () => {
        release()
        tx.skipTransition()
      }
      stop = cancel
      void tx.finished
        .catch(() => {})
        .then(() => {
          clearTimeout(timer)
          release()
          if (stop === cancel) {
            delete root.dataset.passage
            stop = () => {}
          }
        })
    })
  })
}
