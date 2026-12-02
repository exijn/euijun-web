export type ThemeChoice = 'system' | 'light' | 'dark'

let active: ViewTransition | null = null

function resolveEffective(theme: ThemeChoice): 'light' | 'dark' {
  return theme === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : theme
}
function currentEffective(root: HTMLElement): 'light' | 'dark' {
  const value = root.dataset.theme
  return value === 'dark' || (value === 'system' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'
}

// Applies the theme attribute and, for a deliberate user choice, plays the approved left-to-right
// gradient sweep via the View Transition API. Initial loads and system-driven syncs never animate.
export function applyTheme(theme: ThemeChoice, { animate = false }: { animate?: boolean } = {}) {
  const root = document.documentElement
  const nextEffective = resolveEffective(theme)
  const update = () => {
    root.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', nextEffective === 'dark' ? '#17181b' : '#edeef0')
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!animate || reduced || !document.startViewTransition || currentEffective(root) === nextEffective) {
    active?.skipTransition()
    update()
    return
  }
  active?.skipTransition()
  const transition = document.startViewTransition(update)
  active = transition
  transition.finished.catch(() => {}).finally(() => { if (active === transition) active = null })
}
