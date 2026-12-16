import type { folio } from './folio'

type Arrival = {
  canvas: HTMLCanvasElement
  land: typeof folio
  rig: NonNullable<Parameters<typeof folio>[4]>
}
let pending: Arrival | undefined
// The old page and the new one share a Vue render cycle. Retire an unclaimed
// renderer on the next frame, including when navigation was interrupted.
export function pass(arrival: Arrival) {
  pending = arrival
  requestAnimationFrame(() => {
    if (pending === arrival) {
      pending.rig.app.destroy()
      pending = undefined
    }
  })
}
export function receive() {
  const result = pending
  pending = undefined
  return result
}
