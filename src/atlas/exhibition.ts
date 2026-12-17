import { computed, inject, onBeforeUnmount, provide, shallowRef, watch, type InjectionKey } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const showKey: InjectionKey<ReturnType<typeof controller>> = Symbol('exhibition')
function controller() {
  const route = useRoute(),
    router = useRouter()
  const home = shallowRef(''),
    playing = shallowRef(false),
    round = shallowRef(0)
  const visible = shallowRef(!document.hidden)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const running = computed(() => !!home.value && playing.value && visible.value)
  let timer = 0
  // A kiosk is scoped to this document, never persisted into another tab.
  function resume() {
    clearTimeout(timer)
    if (!home.value) return
    if (document.querySelector('dialog[open] input[type=file]')) {
      wait()
      return
    }
    if (route.fullPath !== home.value) void router.replace(home.value)
    window.scrollTo({ top: 0, behavior: 'instant' })
    round.value++
    playing.value = !motion.matches
  }
  function wait() {
    clearTimeout(timer)
    timer = window.setTimeout(resume, 90000)
  }
  function take(e: Event) {
    if (!home.value || (e.target instanceof Element && e.target.closest('.showTools'))) return
    playing.value = false
    wait()
  }
  function visibility() {
    visible.value = !document.hidden
  }
  function preference() {
    playing.value = !!home.value && !motion.matches
  }
  const events = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'input']
  watch(
    () => route.fullPath,
    () => {
      if (route.query.show !== '1' || home.value) return
      home.value = route.fullPath
      preference()
    },
    { immediate: true },
  )
  watch(
    home,
    (path, _, cleanup) => {
      if (!path) return
      for (const type of events) window.addEventListener(type, take, { capture: true, passive: true })
      document.addEventListener('visibilitychange', visibility)
      motion.addEventListener('change', preference)
      cleanup(() => {
        clearTimeout(timer)
        for (const type of events) window.removeEventListener(type, take, true)
        document.removeEventListener('visibilitychange', visibility)
        motion.removeEventListener('change', preference)
      })
    },
    { immediate: true },
  )
  function leave() {
    home.value = ''
    playing.value = false
    const query = { ...route.query }
    delete query.show
    void router.replace({ query })
  }
  return { home, round, running, playing, resume, leave }
}
export function setupShow() {
  const show = controller()
  provide(showKey, show)
  return show
}
export function useShow() {
  return inject(showKey)!
}
// Only visible pages own clocks. No backlog after sleep or interaction.
export function useSequence(delay: number, advance: (step: number) => void, first = delay) {
  const { running } = useShow()
  let timer = 0
  const stop = () => window.clearTimeout(timer)
  watch(
    running,
    (on, _, cleanup) => {
      if (!on) return
      let step = 0
      function tick() {
        if (!running.value) return
        if (!document.querySelector('dialog[open]')) advance(step++)
        timer = window.setTimeout(tick, delay)
      }
      timer = window.setTimeout(tick, first)
      cleanup(stop)
    },
    { immediate: true, flush: 'sync' },
  )
  onBeforeUnmount(stop)
}
