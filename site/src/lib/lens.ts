import { createStore } from './util'

/** 0 = data scientist, 1 = project manager, 2 = co-founder */
export const lensStore = createStore<0 | 1 | 2>(0)
export const LENSES = ['Data', 'PM', 'Founder'] as const
