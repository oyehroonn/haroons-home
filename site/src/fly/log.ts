import { createStore, hhmm } from '../lib/util'

export const flyLogStore = createStore<{ t: string; text: string }[]>([])
export const flyLog = {
  add(text: string) {
    flyLogStore.set(l => [{ t: hhmm(), text }, ...l].slice(0, 8))
  },
}
