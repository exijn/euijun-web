import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export type Language = 'ko' | 'en'
type Phase = 'idle' | 'out' | 'in'

// Only the latest deliberate choice is committed. History navigation cancels pending motion.
export function useLanguageTransition(language: Language, commit: (next: Language) => void, preview = false) {
  const [phase, setPhase] = useState<Phase>('idle')
  // Increments every time the transition reaches a settled idle state, even when `phase` itself
  // was already 'idle' (reduced motion, a same-language no-op, or an interrupted history change).
  // Consumers that need to react to "settled" must watch this counter, not `phase === 'idle'`,
  // since a same-value setState never re-fires effects keyed on `phase`.
  const [settledAt, setSettledAt] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const current = useRef(language)
  const commitRef = useRef(commit)
  useLayoutEffect(() => { current.current = language; commitRef.current = commit }, [language, commit])

  const clear = () => { for (const timer of timers.current) clearTimeout(timer); timers.current = [] }
  const settle = () => { setPhase('idle'); setSettledAt((n) => n + 1) }
  useEffect(() => {
    const historyChange = () => { clear(); settle() }
    addEventListener('popstate', historyChange)
    return () => { clear(); removeEventListener('popstate', historyChange) }
  }, [])

  const change = (next: Language) => {
    clear()
    if (next === current.current) { settle(); return }
    if (preview || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      commitRef.current(next)
      current.current = next
      settle()
      return
    }
    setPhase('out')
    timers.current.push(setTimeout(() => {
      commitRef.current(next)
      current.current = next
      setPhase('in')
      timers.current.push(setTimeout(settle, 260))
    }, 200))
  }
  return { phase, settledAt, change }
}
