import { useEffect, useRef, useState } from 'react'
import type { SiteContent } from '../shared/content'
import { publicContent } from '../shared/content'
import { resolveMetadata } from '../shared/metadata'
import { ThemeSelector, type ThemeChoice } from './components/ThemeSelector'
import { TechnologyCategory } from './components/Technology'
import { useLanguageTransition } from './motion/useLanguageTransition'
import { useHeaderVisibility } from './motion/useHeaderVisibility'
import { applyTheme } from './motion/applyTheme'

type Language = 'ko' | 'en'
const labels = {
  ko: { back: '모든 프로젝트', home: '홈으로', heading: '사용하는 개발 환경 및 도구', intro: '개인 Uses의 전체 13개 분류와 91개 항목입니다. 홈페이지에는 이 중 대표 기술 25개만 간추려 보여줍니다.' },
  en: { back: 'All projects', home: 'Back home', heading: 'Technologies & Tools', intro: 'All 13 categories and 91 entries of my personal Uses. The homepage shows a smaller selection of 25 representative technologies.' },
}

export function UsesPage({ content, preview = false, previewLanguage, previewTheme }: { content: SiteContent; preview?: boolean; previewLanguage?: Language; previewTheme?: 'light' | 'dark' }) {
  const data = preview ? content : publicContent(content)
  const [internalLanguage, setLanguage] = useState<Language>(typeof location !== 'undefined' && location.pathname.startsWith('/en') ? 'en' : 'ko')
  const [internalTheme, setTheme] = useState<ThemeChoice>(() => { try { const saved = localStorage.getItem('profile-theme'); return saved === 'light' || saved === 'dark' ? saved : 'system' } catch { return 'system' } })
  const language = previewLanguage ?? internalLanguage
  const theme = previewTheme ?? internalTheme
  const t = labels[language]
  const { headerRef, scrolled, headerHidden, suspendHeaderScroll } = useHeaderVisibility(preview)
  const languageMotion = useLanguageTransition(language, (next) => {
    if (!preview) {
      history.pushState(null, '', `${next === 'en' ? '/en' : ''}/uses`)
      try { localStorage.setItem('profile-language', next) } catch { /* Navigation remains available. */ }
    }
    setLanguage(next)
  }, preview)
  useEffect(() => { suspendHeaderScroll(false) }, [languageMotion.settledAt, suspendHeaderScroll])
  useEffect(() => {
    if (preview) return
    const sync = () => setLanguage(location.pathname.startsWith('/en/') ? 'en' : 'ko')
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [preview])
  const mountedTheme = useRef(false)
  useEffect(() => {
    if (preview) { applyTheme(theme, { animate: false }); return }
    document.documentElement.lang = language
    applyTheme(theme, { animate: mountedTheme.current })
    mountedTheme.current = true
    try { localStorage.setItem('profile-theme', theme) } catch { /* Keep the current page usable. */ }
  }, [language, theme, preview])
  useEffect(() => {
    if (preview || theme !== 'system') return
    const media = matchMedia('(prefers-color-scheme: dark)')
    const sync = () => applyTheme('system', { animate: false })
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [theme, preview])
  useEffect(() => {
    if (preview) return
    const resolved = resolveMetadata(data.profile, language, undefined, 'uses')
    document.title = resolved.title
    const set = (selector: string, value: string, attribute = 'content') => document.querySelector(selector)?.setAttribute(attribute, value)
    set('meta[name="description"]', resolved.description)
    set('meta[property="og:title"]', resolved.title)
    set('meta[property="og:description"]', resolved.description)
    set('meta[property="og:url"]', resolved.canonical)
    set('meta[property="og:locale"]', resolved.locale)
    set('meta[property="og:image"]', resolved.ogImage)
    set('meta[property="og:image:alt"]', resolved.ogImageAlt)
    set('meta[property="og:image:width"]', resolved.ogImageWidth)
    set('meta[property="og:image:height"]', resolved.ogImageHeight)
    set('meta[name="twitter:image"]', resolved.ogImage)
    set('meta[name="twitter:image:alt"]', resolved.ogImageAlt)
    set('link[rel="canonical"]', resolved.canonical, 'href')
  }, [language, preview, data.profile])
  const home = language === 'en' ? '/en' : '/'
  const uses = data.uses ?? []
  return <div className="profile-site project-site uses-page" data-language-phase={languageMotion.phase}>
    {!preview && <a className="profile-skip" href="#uses-main">{language === 'en' ? 'Skip to content' : '본문으로 바로가기'}</a>}
    <header ref={headerRef} className={'profile-header assembly-header' + (scrolled ? ' is-scrolled' : '') + (headerHidden ? ' is-hidden' : '')}><div className="profile-wrap header-inner"><a className="project-header-home" href={home + '#uses'}><span aria-hidden="true">←</span><span data-lang-text>{t.home}</span></a><div className="header-controls"><div className="language-control" aria-label={language === 'en' ? 'Language' : '언어 선택'}>{(['ko','en'] as const).map((item) => <button key={item} type="button" className={language === item ? 'active' : ''} aria-pressed={language === item} lang={item} onClick={() => { if (item !== language) suspendHeaderScroll(true); languageMotion.change(item) }}>{item.toUpperCase()}</button>)}</div><ThemeSelector value={theme} onChange={setTheme} language={language} /></div></div></header>
    <main id="uses-main" className="profile-wrap project-detail-main uses-detail-main">
      <div className="project-detail-heading"><div><h1 data-lang-text>{t.heading}</h1><p data-lang-text>{t.intro}</p></div></div>
      <div className="uses-groups uses-full-page">{uses.map((group) => <TechnologyCategory key={group.id} group={group} language={language} />)}</div>
    </main>
  </div>
}
