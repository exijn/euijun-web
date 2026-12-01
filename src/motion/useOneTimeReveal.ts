import { useEffect } from 'react'
import type { RefObject } from 'react'

// Add a restrained starting offset only after the observer is ready; content stays readable without JS.
export function useOneTimeReveal(root: RefObject<HTMLDivElement | null>, preview: boolean) {
  useEffect(() => {
    const host = root.current
    if (!host || preview || !('IntersectionObserver' in window)) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return
    const pending = new Set<HTMLElement>()
    const sections = [...host.querySelectorAll<HTMLElement>('[data-unfold]')]
    const restore = (element: HTMLElement, animate = true) => { if (!animate) element.classList.add('reveal-instant'); element.classList.remove('reveal-pending'); element.classList.add('reveal-seen'); pending.delete(element); observer.unobserve(element) }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) restore(entry.target as HTMLElement, movingDown)
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 })
    let lastY = scrollY
    let movingDown = false
    let idle: ReturnType<typeof setTimeout> | undefined
    const update = () => {
      movingDown = scrollY > lastY + 1
      lastY = scrollY
      clearTimeout(idle)
      idle = setTimeout(() => { movingDown = false }, 120)
      for (const element of pending) {
        const box = element.getBoundingClientRect()
        if (box.bottom < 0 || (!movingDown && box.top < innerHeight)) restore(element, false)
        else if (movingDown && box.top < innerHeight * .88) restore(element)
      }
    }
    for (const element of sections) {
      if (element.classList.contains('reveal-seen')) continue
      if (element.getBoundingClientRect().top < innerHeight || element.getBoundingClientRect().bottom < 0 || location.hash === '#' + element.id) { element.classList.add('reveal-instant', 'reveal-seen'); continue }
      element.classList.add('reveal-pending')
      pending.add(element)
      observer.observe(element)
    }
    const focus = (event: FocusEvent) => { const target = event.target as Element; const section = target.closest<HTMLElement>('[data-unfold]'); if (section && pending.has(section)) restore(section, false) }
    const hash = () => { const section = document.getElementById(location.hash.slice(1)); if (section && pending.has(section)) restore(section, false) }
    const motionChange = () => { if (reduced.matches) for (const section of pending) restore(section, false) }
    addEventListener('scroll', update, { passive: true }); addEventListener('hashchange', hash)
    host.addEventListener('focusin', focus); reduced.addEventListener('change', motionChange)
    return () => { observer.disconnect(); clearTimeout(idle); removeEventListener('scroll', update); removeEventListener('hashchange', hash); host.removeEventListener('focusin', focus); reduced.removeEventListener('change', motionChange); for (const section of pending) section.classList.remove('reveal-pending') }
  }, [root, preview])
}
