// Gesture-driven foley. The friction envelope follows presented frames, not DOM event count.
export function iceSound() {
  const ctx = new AudioContext()
  const master = ctx.createGain(),
    compressor = ctx.createDynamicsCompressor()
  master.gain.value = 0.58
  master.connect(compressor).connect(ctx.destination)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  function band(frequency: number, q: number, level: number) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      amp = ctx.createGain()
    source.buffer = noise
    source.loop = true
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = q
    amp.gain.value = level
    source.connect(filter).connect(amp).connect(master)
    source.start(0, Math.random() * 3)
    return { filter, amp, source }
  }
  const wind = band(164, 1.9, 0.23),
    air = band(790, 2.2, 0.024)
  const grit = band(4270, 1.4, 0),
    drag = band(640, 4, 0)
  function resonance(f: number, end: number, level: number, duration: number, wait = 0) {
    const osc = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + wait
    osc.frequency.setValueAtTime(f, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + duration)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.exponentialRampToValueAtTime(level, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    osc.connect(g).connect(master)
    osc.start(t)
    osc.stop(t + duration + 0.02)
  }
  let prevX = 0,
    prevY = 0,
    prevT = -1,
    touch = false,
    dir = 0,
    grain = 0
  function frame(x: number, y: number, held: boolean) {
    const t = ctx.currentTime,
      dt = Math.max(0.008, t - prevT),
      dx = x - prevX,
      dy = y - prevY
    const velocity = held && touch ? Math.min(1, Math.hypot(dx, dy) / dt) : 0
    const direction = Math.atan2(dy, dx)
    const turn = velocity > 0.03 ? (1 - Math.cos(direction - dir)) * 0.5 : 0
    if (held && !touch) {
      resonance(243, 92, 0.15, 0.27)
      resonance(1140, 820, 0.035, 0.16)
    }
    const level = velocity ** 0.55
    wind.filter.frequency.setTargetAtTime(154 + 28 * Math.sin(t * 0.28), t, 0.5)
    air.amp.gain.setTargetAtTime(0.022 + 0.008 * Math.cos(t * 0.51), t, 0.5)
    grit.filter.frequency.setTargetAtTime(3020 + 3000 * level + 850 * Math.cos(direction), t, 0.026)
    grit.amp.gain.setTargetAtTime(0.12 * level + 0.067 * turn, t, held ? 0.02 : 0.04)
    drag.filter.frequency.setTargetAtTime(470 + 315 * level + 130 * Math.sin(direction), t, 0.04)
    drag.amp.gain.setTargetAtTime(0.18 * level, t, 0.037)
    if (velocity > 0.03 && t > grain) {
      grain = t + 0.072 + 0.075 * Math.random()
      resonance(1420 + turn * 1030 + velocity * 520, 780 + velocity * 530, 0.013 * level, 0.092)
    }
    if (velocity > 0.03) dir = direction
    prevT = t
    prevX = x
    prevY = y
    touch = held
  }
  return {
    resume() {
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    },
    frame,
    open() {
      frame(prevX, prevY, false)
      resonance(180, 38, 0.37, 1.24)
      for (const [i, f] of [451, 671, 904, 1325, 1793, 2694].entries())
        resonance(f * 0.81, f, 0.073 / (1 + i * 0.34), 1.32 - i * 0.067, i * 0.054)
      const t = ctx.currentTime
      air.amp.gain.setTargetAtTime(0.36, t, 0.15)
      air.amp.gain.setTargetAtTime(0, t + 0.36, 0.29)
    },
    close() {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.024)
      window.setTimeout(() => {
        void ctx.close()
      }, 140)
    },
  }
}
