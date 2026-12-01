import { useLayoutEffect, useState } from 'react'
import type { RefObject } from 'react'

export function useProfileMotion(root: RefObject<HTMLDivElement | null>, language: string, content: unknown) {
  const [revision, setRevision] = useState(0)

  useLayoutEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setRevision((value) => value + 1)
    reduced.addEventListener('change', onChange)
    return () => reduced.removeEventListener('change', onChange)
  }, [])

  useLayoutEffect(() => {
    const element = root.current
    if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let active = true
    let refreshTimer = 0
    let motion: { revert: () => void; refresh: () => void } | undefined
    const refresh = () => {
      clearTimeout(refreshTimer)
      refreshTimer = window.setTimeout(() => { if (active) motion?.refresh() }, 120)
    }
    let width = element.getBoundingClientRect().width
    let height = element.getBoundingClientRect().height
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const nextWidth = entry.contentRect.width
      const nextHeight = entry.contentRect.height
      if ((width <= 700) !== (nextWidth <= 700)) setRevision((value) => value + 1)
      else if (Math.abs(nextWidth - width) > 1 || Math.abs(nextHeight - height) > 1) refresh()
      width = nextWidth
      height = nextHeight
    })
    observer.observe(element)
    element.addEventListener('profile-layout-change', refresh)
    const portrait = element.querySelector('.portrait-frame img')
    portrait?.addEventListener('load', refresh)
    void document.fonts.ready.then(() => { if (active) refresh() })

    void import('./engine').then(({ createProfileMotion }) => {
      if (!active || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      motion = createProfileMotion(element, element.getBoundingClientRect().width <= 700)
      element.dataset.motionReady = 'true'
      refresh()
    })

    return () => {
      active = false
      clearTimeout(refreshTimer)
      observer.disconnect()
      element.removeEventListener('profile-layout-change', refresh)
      portrait?.removeEventListener('load', refresh)
      delete element.dataset.motionReady
      motion?.revert()
    }
  }, [root, language, content, revision])
}
