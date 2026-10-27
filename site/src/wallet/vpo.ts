import { createStore } from '../lib/util'

/** The next badge (Founder · VPO). The fly adds a layer each time it visits; it never ships. */
export const vpoStore = createStore({ pct: 34, ver: 3 })
export function buildVpo() {
  let msg = ''
  vpoStore.set(s => {
    let pct = s.pct + Math.round(5 + Math.random() * 7)
    let ver = s.ver
    if (pct >= 97) {
      msg = `Shipped draft v0.${ver} of the VPO badge and started v0.${ver + 1}`
      pct = 10
      ver++
    } else msg = `VPO badge is now ${pct}% built`
    return { pct, ver }
  })
  return msg
}
