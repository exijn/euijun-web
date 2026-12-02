import { useEffect, useRef, useState } from 'react'

// Keep <details open> until a closing animation has finished, so its contents stay rendered.
export function useAnimatedDisclosure() {
  const details = useRef<HTMLDetailsElement>(null)
  const animation = useRef<Animation | null>(null)
  const desired = useRef(false)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => () => { animation.current?.cancel() }, [])

  const toggle = (event: React.MouseEvent<HTMLElement>) => {
    event.preventDefault()
    const element = details.current
    const panel = element?.querySelector<HTMLElement>('[data-disclosure-panel]')
    if (!element || !panel) return
    const opening = !desired.current
    desired.current = opening
    const from = element.open ? panel.getBoundingClientRect().height : 0
    // Fix the current visual height before cancelling a reversed animation.
    panel.style.height = `${from}px`
    panel.style.overflow = 'hidden'
    animation.current?.cancel()
    animation.current = null
    element.open = true
    setExpanded(opening)
    const finish = () => {
      element.open = opening
      panel.style.height = ''
      panel.style.overflow = ''
      element.dispatchEvent(new Event('profile-layout-change', { bubbles: true }))
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !panel.animate) { finish(); return }
    const to = opening ? panel.scrollHeight : 0
    const motion = panel.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 400, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'forwards' })
    animation.current = motion
    motion.onfinish = () => { if (animation.current === motion) { motion.cancel(); animation.current = null; finish() } }
  }

  return { details, expanded, toggle }
}
