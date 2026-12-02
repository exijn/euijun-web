import { useEffect, useRef, useState } from 'react'
import { Icon, type IconName } from './Icon'

export type ThemeChoice = 'system' | 'light' | 'dark'

const choices: { value: ThemeChoice; icon: IconName; ko: string; en: string }[] = [
  { value: 'system', icon: 'monitor', ko: '시스템', en: 'System' },
  { value: 'light', icon: 'sun', ko: '라이트', en: 'Light' },
  { value: 'dark', icon: 'moonStar', ko: '다크', en: 'Dark' },
]

export function ThemeSelector({ value, onChange, language }: { value: ThemeChoice; onChange: (theme: ThemeChoice) => void; language: 'ko' | 'en' }) {
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const options = useRef<(HTMLButtonElement | null)[]>([])
  const current = choices.find((item) => item.value === value) ?? choices[0]
  const label = language === 'ko' ? '화면 테마' : 'Theme'

  useEffect(() => {
    if (!open) return
    options.current[choices.findIndex((item) => item.value === value)]?.focus()
    const outside = (event: PointerEvent) => { if (!container.current?.contains(event.target as Node)) setOpen(false) }
    const focusOutside = (event: FocusEvent) => { if (!container.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', focusOutside)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', focusOutside) }
  }, [open, value])

  const select = (next: ThemeChoice) => { onChange(next); setOpen(false); trigger.current?.focus() }
  const keyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus(); return }
    if (!open || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const active = options.current.findIndex((item) => item === document.activeElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1 : (active + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length
    options.current[next]?.focus()
    onChange(choices[next].value)
  }

  return <div className="theme-control" ref={container} onKeyDown={keyDown}>
    <button ref={trigger} type="button" className="theme-trigger" aria-label={`${label}: ${language === 'ko' ? current.ko : current.en}`} aria-expanded={open} onClick={() => setOpen(!open)}>
      <Icon name={current.icon} /><span className="theme-trigger-label">{language === 'ko' ? current.ko : current.en}</span><Icon name="chevronDown" className="theme-chevron" />
    </button>
    {open && <div className="theme-popover" role="radiogroup" aria-label={label}>
      {choices.map((item, index) => <button key={item.value} ref={(node) => { options.current[index] = node }} type="button" role="radio" aria-checked={value === item.value} data-theme-choice={item.value} className="theme-option" onClick={() => select(item.value)}><Icon name={item.icon} /><span>{language === 'ko' ? item.ko : item.en}</span>{value === item.value && <Icon name="check" className="theme-check" />}</button>)}
    </div>}
  </div>
}
