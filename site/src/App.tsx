import { lazy, Suspense, useEffect, useState } from 'react'
import Gate from './gate/Gate'

// the 3D site stays unloaded until someone picks the tour; the static path never pays for it
const loadSite = () => import('./Site')
const Site = lazy(loadSite)

const enteredAlready = () => {
  // A shared link goes straight to the notes, even on a first visit.
  if (location.hash === '#endorsements') return true
  try {
    return sessionStorage.getItem('hh_view') === 'tour'
  } catch {
    return false
  }
}

export default function App() {
  const [entered, setEntered] = useState(enteredAlready)
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    document.documentElement.dataset.ready = '1'
  }, [])
  const enter = () => {
    setEntered(true)
    setLeaving(true)
  }
  return (
    <>
      {entered && (
        <Suspense fallback={null}>
          <Site />
        </Suspense>
      )}
      {(!entered || leaving) && <Gate onPreload={loadSite} onEnter={enter} onGone={() => setLeaving(false)} />}
    </>
  )
}
