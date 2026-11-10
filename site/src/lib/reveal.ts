/**
 * The small motion layer: things rise in when they scroll into view, the primary buttons lean
 * toward the cursor, and the background haze drifts with the page. No library, three functions.
 */
import { reduceMotion } from './util'

/** Adds .in to every [data-reveal] element the first time it shows. Returns a stop function. */
export function watchReveals() {
  if (reduceMotion) {
    document.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('in'))
    return () => {}
  }
  const watcher = new IntersectionObserver(
    entries => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add('in')
          watcher.unobserve(entry.target)
        }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  )
  const look = () => document.querySelectorAll('[data-reveal]:not(.in)').forEach(el => watcher.observe(el))
  look()
  // sections that mount later (lazy 3D, loaded data) get picked up too
  const changes = new MutationObserver(look)
  changes.observe(document.body, { childList: true, subtree: true })
  return () => {
    watcher.disconnect()
    changes.disconnect()
  }
}

/** Primary buttons follow the cursor by a few pixels while it is over them. */
export function attachMagnets() {
  if (reduceMotion) return () => {}
  const move = (e: PointerEvent) => {
    const button = (e.target as Element).closest<HTMLElement>('.btn.primary')
    if (!button || e.pointerType !== 'mouse') return
    const box = button.getBoundingClientRect()
    const dx = (e.clientX - (box.left + box.width / 2)) / box.width
    const dy = (e.clientY - (box.top + box.height / 2)) / box.height
    button.style.transform = `translate(${(dx * 6).toFixed(1)}px,${(dy * 5).toFixed(1)}px)`
  }
  const leave = (e: PointerEvent) => {
    const button = (e.target as Element).closest<HTMLElement>('.btn.primary')
    if (button) button.style.transform = ''
  }
  document.addEventListener('pointermove', move, { passive: true })
  document.addEventListener('pointerout', leave, { passive: true })
  return () => {
    document.removeEventListener('pointermove', move)
    document.removeEventListener('pointerout', leave)
  }
}

/** The three colour blobs behind the page move at different speeds as you scroll. */
export function parallaxHaze() {
  const blobs = document.querySelectorAll<HTMLElement>('.haze i')
  if (reduceMotion || !blobs.length) return () => {}
  const speeds = [-0.12, 0.08, -0.05]
  let raf = 0
  const place = () => {
    raf = 0
    blobs.forEach((blob, i) => (blob.style.transform = `translateY(${(scrollY * speeds[i]).toFixed(1)}px)`))
  }
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(place)
  }
  addEventListener('scroll', onScroll, { passive: true })
  place()
  return () => {
    removeEventListener('scroll', onScroll)
    cancelAnimationFrame(raf)
  }
}
