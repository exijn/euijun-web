import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export type Language = 'ko' | 'en'
type Phase = 'idle' | 'out' | 'in'

// Only the latest deliberate choice is committed. History navigation cancels pending motion.
export function useLanguageTransition(language: Language, commit: (next: Language) => void, preview = false) {
  const [phase, setPhase] = useState<Phase>('idle')
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const current = useRef(language)
  const commitRef = useRef(commit)
  useLayoutEffect(() => { current.current = language; commitRef.current = commit }, [language, commit])

  const clear = () => { for (const timer of timers.current) clearTimeout(timer); timers.current = [] }
  useEffect(() => {
    const historyChange = () => { clear(); setPhase('idle') }
    addEventListener('popstate', historyChange)
    return () => { clear(); removeEventListener('popstate', historyChange) }
  }, [])

  const change = (next: Language) => {
    clear()
    if (next === current.current) { setPhase('idle'); return }
    if (preview || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      commitRef.current(next)
      setPhase('idle')
      return
    }
    setPhase('out')
    timers.current.push(setTimeout(() => {
      commitRef.current(next)
      current.current = next
      setPhase('in')
      timers.current.push(setTimeout(() => setPhase('idle'), 260))
    }, 200))
  }
  return { phase, change }
}
