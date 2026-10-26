import { useSyncExternalStore } from 'react'

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const rnd = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)]
export const reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const hhmm = (d = new Date()) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')

export function inView(el: Element | null | undefined, pad = 10) {
  if (!el || !el.isConnected) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.bottom > pad && r.top < innerHeight - pad && r.right > pad && r.left < innerWidth - pad
}

export function tok(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

export function loadImg(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image()
    i.crossOrigin = 'anonymous'
    i.onload = () => res(i)
    i.onerror = rej
    i.src = src
  })
}

/** Minimal external store usable from React and from plain modules (the fly). */
export function createStore<T>(init: T) {
  let state = init
  const subs = new Set<() => void>()
  const get = () => state
  const set = (fn: (s: T) => T) => {
    state = fn(state)
    subs.forEach(f => f())
  }
  const sub = (f: () => void) => {
    subs.add(f)
    return () => {
      subs.delete(f)
    }
  }
  function use<U>(sel: (s: T) => U): U {
    return useSyncExternalStore(sub, () => sel(state), () => sel(state))
  }
  return { get, set, sub, use }
}

type Fn = (...a: any[]) => void
const listeners = new Map<string, Set<Fn>>()
export const bus = {
  on(e: string, f: Fn) {
    if (!listeners.has(e)) listeners.set(e, new Set())
    listeners.get(e)!.add(f)
    return () => {
      listeners.get(e)!.delete(f)
    }
  },
  emit(e: string, ...a: any[]) {
    listeners.get(e)?.forEach(f => f(...a))
  },
}

/** Seeded PRNG so "natural" scatter stays the same between renders. */
export function seeded(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
