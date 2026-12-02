import { useCallback, useEffect, useRef, useState } from 'react'

// Programmatic reading-position corrections are not a change in the visitor's scroll direction.
export function useHeaderVisibility(preview = false, menuOpen = false) {
  const headerRef = useRef<HTMLElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const suspended = useRef(false)
  const syncPosition = useRef<() => void>(() => {})

  useEffect(() => {
    if (preview) return
    let lastY = scrollY
    let distance = 0
    let frame = 0
    const update = () => {
      frame = 0
      const y = scrollY
      const delta = y - lastY
      lastY = y
      setScrolled(y > 24)
      if (y < 2) { setHidden(false); distance = 0; return }
      if (suspended.current) { distance = 0; return }
      if (Math.sign(delta) !== Math.sign(distance)) distance = 0
      distance += delta
      const busy = menuOpen || headerRef.current?.querySelector(':focus-visible') || headerRef.current?.querySelector('.theme-trigger[aria-expanded="true"]')
      if (busy || distance < -16) { setHidden(false); distance = 0 }
      else if (distance > 50) { setHidden(true); distance = 0 }
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    const focus = () => setHidden(false)
    syncPosition.current = () => { lastY = scrollY; distance = 0; setScrolled(scrollY > 24); if (scrollY < 2) setHidden(false) }
    schedule()
    addEventListener('scroll', schedule, { passive: true })
    headerRef.current?.addEventListener('focusin', focus)
    const header = headerRef.current
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', schedule); header?.removeEventListener('focusin', focus) }
  }, [menuOpen, preview])

  const suspendHeaderScroll = useCallback((value: boolean) => { suspended.current = value; syncPosition.current() }, [])
  const showHeader = useCallback(() => setHidden(false), [])
  return { headerRef, scrolled, headerHidden: hidden, suspendHeaderScroll, showHeader }
}
