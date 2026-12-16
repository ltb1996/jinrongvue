export const week = [150, 230, 224, 218, 135, 147, 260]
export const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
export function mark(t: number) {
  const k = Math.min(5, Math.floor(t * 6)),
    q = t * 6 - k
  return { x: 0.13 + t * 0.74, y: 0.64 - ((1 - q) * week[k] + q * week[k + 1] - 135) * 0.00157 }
}
let context: AudioContext | undefined
export function chime(i: number) {
  if (!window.AudioContext) return
  const ac = (context ??= new AudioContext())
  if (ac.state === 'suspended') void ac.resume()
  const now = ac.currentTime
  for (const overtone of [1, 2.008, 3.02]) {
    const wave = ac.createOscillator(),
      amp = ac.createGain(),
      pan = ac.createStereoPanner()
    wave.frequency.value = [294, 370, 440, 494, 587, 740, 880][i] * overtone
    amp.gain.setValueAtTime(0, now)
    amp.gain.linearRampToValueAtTime(0.065 / (overtone * overtone), now + 0.018)
    amp.gain.exponentialRampToValueAtTime(0.00001, now + 1 / overtone)
    pan.pan.value = (i - 3) * 0.22
    wave.connect(amp).connect(pan).connect(ac.destination)
    wave.start()
    wave.stop(now + 1.05)
    wave.onended = () => {
      wave.disconnect()
      amp.disconnect()
      pan.disconnect()
    }
  }
}
