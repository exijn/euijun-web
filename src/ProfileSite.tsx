import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { SiteContent, Project } from '../shared/content'
import { defaultPortfolioPath, localizedDate, localizedPeriod, portfolioDocumentUrl, portfolioStatus, publicContent } from '../shared/content'
import { resolveMetadata } from '../shared/metadata'
import { copyText, saveVCard, shareProfile } from './contact'
import { useOneTimeReveal } from './motion/useOneTimeReveal'
import { Icon, type IconName } from './components/Icon'
import { ThemeSelector } from './components/ThemeSelector'
import { useLanguageTransition } from './motion/useLanguageTransition'
import { useAnimatedDisclosure } from './motion/useAnimatedDisclosure'
import { useHeaderVisibility } from './motion/useHeaderVisibility'
import { HomepageTechShowcase } from './components/Technology'
import { applyTheme } from './motion/applyTheme'

type Language = 'ko' | 'en'
type Theme = 'light' | 'dark' | 'system'
const copy = {
  ko: { skip: '본문으로 바로가기', about: '소개', focus: '관심을 두는 일', now: '현재 활동', projects: '만든 서비스', side: '작은 프로젝트', journey: '함께한 일', oss: '오픈소스', writing: '글', interests: '관심사', events: '행사와 커뮤니티', uses: '사용하는 개발 환경 및 도구', usesAll: '전체 기술 및 개발 도구 보기', toc: '목차', connect: '연락하기', menu: '메뉴', close: '메뉴 닫기', portfolio: '포트폴리오', portfolioPreparing: '준비 중', portfolioView: '포트폴리오 보기', portfolioDownload: '다운로드', portfolioUpdated: '최근 수정', socialHeading: '연결', emailSend: '이메일 보내기', koreanPdf: '한국어 PDF', open: '열기', repository: '저장소', links: '바로가기', owned: '직접 만든 도구', contributed: '기여한 프로젝트', contact: '연락과 공유', email: '이메일 복사', saved: '이메일을 복사했습니다.', discordCopied: 'Discord 사용자명을 복사했습니다.', copyFailed: '복사하지 못했습니다. 이메일 링크를 사용해 주세요.', save: '연락처 저장', share: '프로필 공유', shared: '공유했습니다.', linkCopied: '프로필 링크를 복사했습니다.', shareFailed: '공유하지 못했습니다. 주소를 직접 복사해 주세요.', theme: '화면 테마', system: '시스템', light: '라이트', dark: '다크', top: '맨 위로', updated: '업데이트', role: '역할', status: '상태', more: '상세 보기', school: '재학', getInTouch: '프로젝트나 오픈소스 이야기를 나누고 싶다면 연락 주세요.' },
  en: { skip: 'Skip to content', about: 'About', focus: 'What I focus on', now: 'Now', projects: 'Services', side: 'Side projects', journey: 'Along the way', oss: 'Open source', writing: 'Writing', interests: 'Interests', events: 'Events & Community', uses: 'Things I use', usesAll: 'View all technologies and tools', toc: 'Contents', connect: 'Connect', menu: 'Menu', close: 'Close menu', portfolio: 'Portfolio', portfolioPreparing: 'Coming soon', portfolioView: 'View Portfolio', portfolioDownload: 'Download', portfolioUpdated: 'Updated', socialHeading: 'Find me', emailSend: 'Send email', koreanPdf: 'Korean PDF', open: 'Open', repository: 'Repository', links: 'Links', owned: 'A tool I built', contributed: 'Contributions', contact: 'Contact and share', email: 'Copy email', saved: 'Email copied.', discordCopied: 'Discord username copied.', copyFailed: 'Could not copy. Please use the email link.', save: 'Save contact', share: 'Share profile', shared: 'Profile shared.', linkCopied: 'Profile link copied.', shareFailed: 'Could not share. Please copy the URL directly.', theme: 'Theme', system: 'System', light: 'Light', dark: 'Dark', top: 'Back to top', updated: 'Updated', role: 'Role', status: 'Status', more: 'View project', school: 'Student', getInTouch: 'Get in touch about projects or open source.' },
} as const

function useLanguage(forced?: Language) {
  const [language, setLanguage] = useState<Language>(forced ?? (typeof location !== 'undefined' && location.pathname.startsWith('/en') ? 'en' : 'ko'))
  useEffect(() => {
    if (forced) { document.documentElement.lang = forced; return }
    const sync = () => setLanguage(location.pathname.startsWith('/en') ? 'en' : 'ko')
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [forced])
  const current = forced ?? language
  useEffect(() => { document.documentElement.lang = current }, [current])
  const switchLanguage = (next: Language) => {
    if (forced) { setLanguage(next); return }
    const url = (next === 'en' ? '/en' : '/') + location.hash
    history.pushState(null, '', url)
    try { localStorage.setItem('profile-language', next) } catch { /* Navigation still works when storage is unavailable. */ }
    setLanguage(next)
  }
  return [current, switchLanguage] as const
}

function useTheme(forced?: Theme) {
  const [theme, setTheme] = useState<Theme>(() => {
    if (forced) return forced
    try { const saved = localStorage.getItem('profile-theme'); return saved === 'light' || saved === 'dark' ? saved : 'system' } catch { return 'system' }
  })
  const mounted = useRef(false)
  useEffect(() => {
    const next = forced ?? theme
    applyTheme(next, { animate: mounted.current })
    mounted.current = true
    if (!forced) { try { localStorage.setItem('profile-theme', next) } catch { /* Keep the current page usable. */ } }
  }, [theme, forced])
  useEffect(() => {
    if ((forced ?? theme) !== 'system') return
    const media = matchMedia('(prefers-color-scheme: dark)')
    const sync = () => applyTheme('system', { animate: false })
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [theme, forced])
  return [theme, setTheme] as const
}

function localized(ko: string, en: string | undefined, language: Language) { return language === 'en' && en ? en : ko }
function profileIcon(name: string | undefined): IconName { return (['code','server','people','layers','branch','terminal','spark','gitPullRequest'] as string[]).includes(name ?? '') ? name as IconName : 'spark' }
function Outbound({ href, children, className = '' }: { href: string; children: React.ReactNode; className?: string }) { return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<span className="out-arrow" aria-hidden="true">↗</span></a> }
function SectionHeading({ id, icon, children }: { id: string; icon: IconName; children: React.ReactNode }) { return <h2 id={id} className="section-title"><Icon name={icon} /><span data-lang-text>{children}</span></h2> }

export function Site({ content, preview = false, previewLanguage, previewTheme }: { content: SiteContent; preview?: boolean; previewLanguage?: Language; previewTheme?: Theme }) {
  const publicData = useMemo(() => publicContent(content), [content])
  const { profile } = publicData
  const [language, setLanguage] = useLanguage(previewLanguage)
  const languageMotion = useLanguageTransition(language, setLanguage, preview)
  const [theme, setTheme] = useTheme(previewTheme)
  const t = copy[language]
  useEffect(() => {
    if (preview) return
    const name = language === 'en' ? profile.englishName : profile.name
    const resolved = resolveMetadata(profile, language)
    document.title = name
    const set = (selector: string, value: string, attribute = 'content') => document.querySelector(selector)?.setAttribute(attribute, value)
    set('meta[name="description"]', resolved.description)
    set('meta[property="og:title"]', name)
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
  }, [language, preview, profile])
  const root = useRef<HTMLDivElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const { headerRef, scrolled, headerHidden, suspendHeaderScroll, showHeader } = useHeaderVisibility(preview, menuOpen)
  const languageAnchor = useRef<{ id: string; top: number } | null>(null)
  useEffect(() => { suspendHeaderScroll(false) }, [languageMotion.settledAt, suspendHeaderScroll])
  useLayoutEffect(() => {
    const anchor = languageAnchor.current
    languageAnchor.current = null
    if (!anchor) return
    const section = document.getElementById(anchor.id)
    if (section) scrollBy({ top: section.getBoundingClientRect().top - anchor.top, behavior: 'instant' })
  }, [language])
  useOneTimeReveal(root, preview)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const mobileNavRef = useRef<HTMLElement>(null)
  const [menuEdges, setMenuEdges] = useState({ above: false, below: false })
  useEffect(() => {
    if (!menuOpen) return
    const keyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') { setMenuOpen(false); menuButtonRef.current?.focus() } }
    const outside = (event: PointerEvent) => { if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false) }
    addEventListener('keydown', keyDown)
    document.addEventListener('pointerdown', outside)
    return () => { removeEventListener('keydown', keyDown); document.removeEventListener('pointerdown', outside) }
  }, [menuOpen, headerRef])
  useEffect(() => {
    if (preview) return
    const desktop = matchMedia('(min-width: 901px)')
    const closeOnDesktop = () => { if (desktop.matches) setMenuOpen(false) }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [preview])
  const [activeSection, setActiveSection] = useState('top')
  const [message, setMessage] = useState('')
  useEffect(() => { if (!message) return; const timer = setTimeout(() => setMessage(''), 4000); return () => clearTimeout(timer) }, [message])
  const main = publicData.projects.filter((item) => item.category !== 'side')
  const side = publicData.projects.filter((item) => item.category === 'side')
  const activities = publicData.activities
  const now = publicData.now ?? []
  const interests = publicData.interests ?? []
  const events = useMemo(() => publicData.events ?? [], [publicData.events])
  const projectById = useMemo(() => new Map(publicData.projects.map((item) => [item.id, item])), [publicData.projects])
  const uses = publicData.uses ?? []
  const homepageUses = publicData.homepageUses ?? []
  const owned = publicData.openSource.owned ?? []
  const representative = publicData.openSource.representativeIds ?? []
  const contributions = representative.map((id) => publicData.openSource.contributions.find((item) => item.id === id && item.status === 'merged')).filter((item) => item !== undefined)
  const links = (profile.links ?? []).filter((item) => item.published)
  const portfolio = profile.portfolio
  const portfolioVisible = portfolioStatus(portfolio) !== 'hidden'
  const portfolioUrl = portfolioDocumentUrl(portfolio)
  const nav = useMemo(() => [{ id: 'top', label: language === 'ko' ? '프로필' : 'Profile' }, { id: 'about', label: t.about }, ...(portfolioVisible ? [{ id: 'portfolio', label: t.portfolio }] : []), ...(now.length ? [{ id: 'now', label: t.now }] : []), ...(main.length ? [{ id: 'projects', label: t.projects }] : []), ...(activities.length ? [{ id: 'journey', label: t.journey }] : []), ...(side.length ? [{ id: 'side', label: t.side }] : []), ...(owned.length || contributions.length ? [{ id: 'oss', label: t.oss }] : []), ...(events.length ? [{ id: 'events', label: t.events }] : []), ...(interests.length ? [{ id: 'interests', label: t.interests }] : []), ...(homepageUses.length ? [{ id: 'uses', label: t.uses }] : []), { id: 'connect', label: t.connect }], [language, t, portfolioVisible, now.length, main.length, activities.length, side.length, owned.length, contributions.length, events.length, interests.length, homepageUses.length])
  useEffect(() => {
    if (!menuOpen) return
    const element = mobileNavRef.current
    if (!element) return
    let frame = 0
    const update = () => {
      frame = 0
      const above = element.scrollTop > 2
      const below = element.scrollTop + element.clientHeight < element.scrollHeight - 2
      setMenuEdges((previous) => previous.above === above && previous.below === below ? previous : { above, below })
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    const observer = new ResizeObserver(schedule)
    observer.observe(element)
    window.addEventListener('resize', schedule)
    window.visualViewport?.addEventListener('resize', schedule)
    element.addEventListener('scroll', schedule, { passive: true })
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', schedule)
      window.visualViewport?.removeEventListener('resize', schedule)
      element.removeEventListener('scroll', schedule)
    }
  }, [menuOpen, language, nav])
  useEffect(() => {
    if (preview || !location.hash) return
    // A programmatic jump to any hash target (not just #top) must not read as a user scrolling down.
    suspendHeaderScroll(true)
    showHeader()
    const frame = requestAnimationFrame(() => {
      let id = ''
      try { id = decodeURIComponent(location.hash.slice(1)) } catch { /* Ignore malformed fragments. */ }
      const eventId = id.startsWith('event-') ? id.slice(6) : ''
      const validEvent = events.some((item) => item.id === eventId && !item.url && item.project)
      const target = document.getElementById(id)
      if (location.hash === '#top') scrollTo({ top: 0, behavior: 'instant' })
      else if (target && (scrollY < 24 || validEvent)) target.scrollIntoView({ block: 'start', behavior: 'instant' })
      if (validEvent) target?.querySelector<HTMLAnchorElement>('.event-project-link')?.focus({ preventScroll: true })
      requestAnimationFrame(() => suspendHeaderScroll(false))
    })
    return () => cancelAnimationFrame(frame)
  }, [events, preview, showHeader, suspendHeaderScroll])
  useEffect(() => {
    if (preview) return
    const exactTop = () => { if (location.hash === '#top') { scrollTo({ top: 0, behavior: 'instant' }); showHeader() } }
    addEventListener('hashchange', exactTop)
    addEventListener('popstate', exactTop)
    return () => { removeEventListener('hashchange', exactTop); removeEventListener('popstate', exactTop) }
  }, [preview, showHeader])
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const line = innerHeight * .35
      let current = 'top'
      for (const item of nav) { const element = document.getElementById(item.id); if (element && element.getBoundingClientRect().top <= line) current = item.id }
      if (scrollY > 100 && scrollY + innerHeight >= document.documentElement.scrollHeight - 8) current = nav[nav.length - 1].id
      setActiveSection(current)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    schedule(); addEventListener('scroll', schedule, { passive: true }); addEventListener('resize', schedule); addEventListener('hashchange', schedule)
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', schedule); removeEventListener('resize', schedule); removeEventListener('hashchange', schedule) }
  }, [nav])
  useEffect(() => {
    if (preview) return
    const names: Record<string, [string, string]> = { top: ['', ''], about: ['소개', 'About'], portfolio: ['포트폴리오', 'Portfolio'], now: ['현재 활동', 'Now'], projects: ['만든 서비스', 'Services'], journey: ['함께한 일', 'Journey'], side: ['작은 프로젝트', 'Side Projects'], oss: ['오픈소스', 'Open Source'], events: ['대외 활동', 'Events'], interests: ['관심 분야', 'Interests'], uses: ['개발 도구', 'Uses'], connect: ['연락하기', 'Connect'] }
    const name = language === 'ko' ? profile.name : profile.englishName
    const label = names[activeSection]?.[language === 'ko' ? 0 : 1]
    const title = label ? `${name} · ${label}` : name
    if (document.title !== title) document.title = title
  }, [activeSection, language, preview, profile.name, profile.englishName])
  const name = language === 'ko' ? profile.name : profile.englishName
  const otherName = language === 'ko' ? profile.englishName : profile.name
  const profileUrl = profile.website.replace(/\/$/, '') + (language === 'en' ? '/en' : '/')
  const notify = (value: string) => setMessage(value)
  const copyEmail = async () => { try { await copyText(profile.email); notify(t.saved) } catch { notify(t.copyFailed) } }
  const copyUsername = async (username: string) => { try { await copyText(username); notify(t.discordCopied) } catch { notify(language === 'ko' ? '사용자명을 복사하지 못했습니다.' : 'Could not copy username.') } }
  const socialIcon = (platform: string) => platform === 'github' || platform === 'linkedin' || platform === 'instagram' || platform === 'discord' ? <span className="brand-icon" style={{ maskImage: `url(/icons/${platform}.svg)` }} aria-hidden="true" /> : <Icon name="mail" />
  const socialBody = (item: typeof links[number]) => <>{socialIcon(item.icon || item.platform)}<span className="hero-social-copy"><strong data-lang-text>{localized(item.label, item.labelEn, language)}</strong><small data-lang-text>{item.username || localized(item.description, item.descriptionEn, language)}</small></span><Icon name={item.action === 'copy' ? 'copy' : 'external'} className="social-action-icon" /></>
  const share = async () => { try { const result = await shareProfile(name, profileUrl); if (result === 'shared') notify(t.shared); if (result === 'copied') notify(t.linkCopied) } catch { notify(t.shareFailed) } }
  const switchTo = (next: Language) => {
    if (next === language) return
    suspendHeaderScroll(true)
    if (next !== language && scrollY > 24) {
      const readingLine = innerHeight * .35
      const sections = [...(root.current?.querySelectorAll<HTMLElement>('[data-unfold]') ?? [])]
      const section = sections.find((item) => { const rect = item.getBoundingClientRect(); return rect.top <= readingLine && rect.bottom >= readingLine })
      if (section) languageAnchor.current = { id: section.id, top: section.getBoundingClientRect().top }
    }
    languageMotion.change(next)
  }
  const goTop = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    history.pushState(null, '', '#top')
    showHeader()
    setMenuOpen(false)
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  const downloadPortfolio = async (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (portfolioUrl !== defaultPortfolioPath) return
    event.preventDefault()
    try {
      const response = await fetch(portfolioUrl)
      if (!response.ok || !response.headers.get('content-type')?.includes('application/pdf')) throw new Error('Invalid PDF response')
      const objectUrl = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = '한의준_Backend_Portfolio_2026_1203.pdf'
      link.click()
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
    } catch {
      notify(language === 'ko' ? '다운로드에 실패했습니다. 잠시 후 다시 시도해 주세요.' : 'Download failed. Please try again shortly.')
    }
  }

  return <div className="profile-site" ref={root} data-language-phase={languageMotion.phase}>
    {!preview && <a className="profile-skip" href="#main">{t.skip}</a>}
    {!preview && <header ref={headerRef} className={'profile-header assembly-header' + (scrolled ? ' is-scrolled' : '') + (headerHidden && !menuOpen ? ' is-hidden' : '')}>
      <div className="profile-wrap header-inner">
        <nav className="desktop-nav" aria-label={t.menu}><a href="#about" aria-current={activeSection === 'about' ? 'location' : undefined}><span data-lang-text>{t.about}</span></a>{portfolioVisible && <a href="#portfolio" aria-current={activeSection === 'portfolio' ? 'location' : undefined}><span data-lang-text>{t.portfolio}</span></a>}<a href="#projects" aria-current={activeSection === 'projects' ? 'location' : undefined}><span data-lang-text>{t.projects}</span></a><a href="#journey" aria-current={activeSection === 'journey' ? 'location' : undefined}><span data-lang-text>{t.journey}</span></a><a href="#connect" aria-current={activeSection === 'connect' ? 'location' : undefined}><span data-lang-text>{t.connect}</span></a></nav>
        <div className="header-controls">
          <div className="language-control" aria-label={language === 'ko' ? '언어 선택' : 'Language'}><button type="button" className={language === 'ko' ? 'active' : ''} aria-pressed={language === 'ko'} onClick={() => switchTo('ko')}>KO</button><button type="button" className={language === 'en' ? 'active' : ''} aria-pressed={language === 'en'} onClick={() => switchTo('en')}>EN</button></div>
          <ThemeSelector value={theme} onChange={setTheme} language={language} />
          <button ref={menuButtonRef} className="mobile-menu-button" type="button" aria-label={menuOpen ? t.close : t.toc} aria-expanded={menuOpen} aria-controls="profile-mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? '×' : '☷'}</button>
        </div>
      </div>
      {menuOpen && <nav ref={mobileNavRef} className={'mobile-nav' + (menuEdges.above ? ' has-more-above' : '') + (menuEdges.below ? ' has-more-below' : '')} id="profile-mobile-menu" aria-label={t.toc}>{nav.map((item) => <a key={item.id} href={'#' + item.id} aria-current={activeSection === item.id ? 'location' : undefined} onClick={item.id === 'top' ? goTop : () => setMenuOpen(false)}><span data-lang-text>{item.label}</span></a>)}</nav>}
    </header>}
    {!preview && <nav className="profile-toc" aria-label={t.toc} tabIndex={0}>{nav.map((item) => <a key={item.id} href={'#' + item.id} onClick={item.id === 'top' ? goTop : undefined} aria-label={item.label} aria-current={activeSection === item.id ? 'location' : undefined}><span className="toc-mark" aria-hidden="true"/><span className="toc-label">{item.label}</span></a>)}</nav>}

    <main id="main" tabIndex={-1}>
      <section className="profile-wrap hero-section" id="top" aria-labelledby="profile-name">
        <div className="hero-card assembly-card">
          <div className="hero-main">
            {profile.photo.image && <div className="portrait-motion"><div className="portrait-frame assembly assembly-photo"><img src={profile.photo.image} alt={localized(profile.photo.alt, profile.photo.altEn, language)} width="360" height="480" fetchPriority="high" /></div></div>}
            <div className="hero-copy">
              <p className="eyebrow assembly assembly-1"><span data-lang-text>{localized(profile.school, profile.schoolEn, language)}</span><span data-lang-text>{[localized(profile.department ?? '', profile.departmentEn, language), t.school].filter(Boolean).join(' · ')}</span></p>
              <h1 id="profile-name" className="name-reveal"><span className="name-mask" data-lang-text>{name}</span></h1>
              <p className="secondary-name"><span className="assembly assembly-3" data-lang-text>{otherName}</span></p>
              <p className="hero-role"><span className="assembly assembly-3" data-lang-text>{localized(profile.role, profile.roleEn, language)}</span></p>
              {(profile.leadershipRole || profile.leadershipRoleEn) && <p className="hero-leadership assembly assembly-3"><Icon name="people" /><span data-lang-text>{localized(profile.leadershipRole ?? '', profile.leadershipRoleEn, language)}</span></p>}
              <p className="hero-intro"><span className="assembly assembly-4" data-lang-text>{localized(profile.tagline, profile.taglineEn, language)}</span></p>
            </div>
          </div>
          <aside className="hero-social-panel" aria-label={language === 'ko' ? '소셜 및 연락처' : 'Social and contact'}>
            <p className="hero-social-heading" data-lang-text>{t.socialHeading}</p>
            <div className="hero-links">
              {links.map((link) => link.action === 'copy' ? <button key={link.id} type="button" className="hero-social-row" aria-label={`${localized(link.label, link.labelEn, language)}: ${link.username} ${language === 'ko' ? '복사' : 'copy'}`} onClick={() => void copyUsername(link.username || '')}>{socialBody(link)}</button> : <a key={link.id} className="hero-social-row" href={link.url} target="_blank" rel="noopener noreferrer">{socialBody(link)}</a>)}
              {profile.email && <a className="hero-social-row hero-email-row" href={'mailto:' + profile.email}><Icon name="mail" /><span className="hero-social-copy"><strong>Email</strong><small data-lang-text>{t.emailSend}</small></span><Icon name="external" className="social-action-icon" /></a>}
            </div>
          </aside>
          <div className="quick-actions">
            {profile.email && <span className="quick-action-motion"><button type="button" onClick={() => void copyEmail()}><Icon name="copy" /><span data-lang-text>{t.email}</span></button></span>}
            <span className="quick-action-motion"><button type="button" onClick={() => saveVCard(profile)}><Icon name="contactRound" /><span data-lang-text>{t.save}</span></button></span>
            <span className="quick-action-motion"><button type="button" onClick={() => void share()}><Icon name="share2" /><span data-lang-text>{t.share}</span></button></span>
          </div>
        </div>
      </section>

      <section className="profile-wrap editorial-section about-section" id="about" data-unfold aria-labelledby="about-title">
        <div className="about-content unfold-inner"><SectionHeading id="about-title" icon="userRound">{localized(publicData.about?.heading || t.focus, publicData.about?.headingEn, language)}</SectionHeading><p data-lang-text>{localized(publicData.about?.introduction || profile.introduction, publicData.about?.introductionEn, language)}</p>{publicData.about && <><div className="identity-list">{publicData.about.identity.map((item) => <div key={item.id}><Icon name={profileIcon(item.icon)} /><strong data-lang-text>{localized(item.title,item.titleEn,language)}</strong><span data-lang-text>{localized(item.description,item.descriptionEn,language)}</span></div>)}</div>{publicData.about.leadership.length > 0 && <div className="leadership-list">{publicData.about.leadership.map((item) => <p key={item.id}><strong data-lang-text>{localized(item.title,item.titleEn,language)}</strong><span data-lang-text>{localized(item.description,item.descriptionEn,language)}</span></p>)}</div>}</>}</div>
      </section>

      {portfolioVisible && <section className="profile-wrap editorial-section portfolio-section" id="portfolio" data-unfold aria-labelledby="portfolio-title"><div className="unfold-inner"><SectionHeading id="portfolio-title" icon="fileText">{t.portfolio}</SectionHeading><div className="portfolio-content"><Icon name="doc" className="portfolio-document-icon" /><div><h3 data-lang-text>{localized(portfolio.title || 'Developer Portfolio', portfolio.titleEn, language)}</h3><p data-lang-text>{localized(portfolio.description || '프로젝트 경험, 기술적 성과 및 개발 활동을 정리한 포트폴리오입니다.', portfolio.descriptionEn || 'A portfolio covering my project experience, technical achievements, and development activities.', language)}</p>{portfolioUrl ? <div className="portfolio-actions"><a href={portfolioUrl} target="_blank" rel="noopener noreferrer" data-lang-text>{t.portfolioView}</a><a href={portfolioUrl} download={portfolioUrl === defaultPortfolioPath ? '한의준_Backend_Portfolio_2026_1203.pdf' : undefined} target="_blank" rel="noopener noreferrer" onClick={(event) => void downloadPortfolio(event)} data-lang-text>{t.portfolioDownload}</a></div> : <span className="portfolio-status"><Icon name="clock" /><span data-lang-text>{t.portfolioPreparing}</span></span>}{portfolioUrl && <small data-lang-text>{[portfolio.updatedAt && `${t.portfolioUpdated} ${localizedDate(portfolio.updatedAt, language)}`, portfolio.fileSize, portfolio.pageCount && (language === 'en' ? `${portfolio.pageCount} pages` : `${portfolio.pageCount}쪽`), language === 'en' && t.koreanPdf].filter(Boolean).join(' · ')}</small>}</div></div></div></section>}

      {now.length > 0 && <section className="profile-wrap editorial-section" id="now" data-unfold aria-labelledby="now-title"><div className="unfold-inner"><div className="section-heading"><SectionHeading id="now-title" icon="activity">{t.now}</SectionHeading>{publicData.nowUpdatedAt && <small data-lang-text>{t.updated} {publicData.nowUpdatedAt}</small>}</div><ul className="now-list">{now.map((item) => <li key={item.id}><strong data-lang-text>{localized(item.title, item.titleEn, language)}</strong>{localized(item.description, item.descriptionEn, language) && <span data-lang-text>{localized(item.description, item.descriptionEn, language)}</span>}</li>)}</ul></div></section>}

      {main.length > 0 && <section className="profile-wrap editorial-section projects-section" id="projects" data-unfold aria-labelledby="projects-title">
        <div className="unfold-inner"><SectionHeading id="projects-title" icon="layers">{t.projects}</SectionHeading><div className="project-list">{main.map((project) => <ProjectRow key={project.id} project={project} language={language} t={t} />)}</div></div>
      </section>}

      {activities.length > 0 && <section className="profile-wrap editorial-section journey-section" id="journey" data-unfold aria-labelledby="journey-title"><div className="unfold-inner"><SectionHeading id="journey-title" icon="history">{t.journey}</SectionHeading><ol className="journey-list">{activities.map((item) => <li key={item.id}><span className="journey-date" data-lang-text>{localizedPeriod(item.period,language)}</span><div className="journey-copy"><strong data-lang-text>{localized(item.title, item.titleEn, language)}</strong>{localized(item.description, item.descriptionEn, language) && <p data-lang-text>{localized(item.description, item.descriptionEn, language)}</p>}</div></li>)}</ol></div></section>}

      {side.length > 0 && <section className="profile-wrap editorial-section side-section" id="side" data-unfold aria-labelledby="side-title"><div className="unfold-inner"><SectionHeading id="side-title" icon="folderCode">{t.side}</SectionHeading><div className="side-list">{side.map((project) => <SideProject key={project.id} project={project} language={language} t={t} />)}</div></div></section>}

      {(owned.length > 0 || contributions.length > 0) && <section className="profile-wrap editorial-section oss-section" id="oss" data-unfold aria-labelledby="oss-title"><div className="unfold-inner"><SectionHeading id="oss-title" icon="gitPullRequest">{t.oss}</SectionHeading>{owned.map((item) => <div key={item.id} className="owned-oss"><span><small data-lang-text>{t.owned}</small><strong>{item.name}</strong><span data-lang-text>{localized(item.description, item.descriptionEn, language)}</span></span><div className="owned-links"><Outbound href={item.url}>GitHub</Outbound>{item.links?.map((link) => <Outbound key={link.id} href={link.url}>{localized(link.label,link.labelEn,language)}</Outbound>)}</div></div>)}{contributions.length > 0 && <div className="contributions"><h3>{publicData.openSource.displayThreshold} <span data-lang-text>{language === 'ko' ? '외부 오픈소스 병합 기여' : 'Merged Open Source Contributions'}</span></h3><ul>{contributions.map((item) => <li key={item.id}><Outbound href={item.url}><strong>{item.name}</strong><span data-lang-text>{localized(item.description, item.descriptionEn, language)}</span></Outbound></li>)}</ul><Outbound href={profile.github}>{language === 'ko' ? 'GitHub에서 더 보기' : 'More on GitHub'}</Outbound></div>}</div></section>}

      {events.length > 0 && <section className="profile-wrap editorial-section" id="events" data-unfold aria-labelledby="events-title"><div className="unfold-inner"><SectionHeading id="events-title" icon="calendarDays">{t.events}</SectionHeading><div className="event-years">{[...new Set(events.map((item) => item.year))].sort((a,b) => b-a).map((year) => <div key={year}><h3>{year}</h3><ul className="event-list">{events.filter((item) => item.year === year).map((item) => {
        const linked = item.project ? projectById.get(item.project) : undefined
        const destination = item.url || (linked?.detailEnabled && linked.slug ? `${language === 'en' ? '/en' : ''}/projects/${linked.slug}?from=events&event=${encodeURIComponent(item.id)}` : linked?.github)
        return <li key={item.id} id={`event-${item.id}`}>
          <div className="event-row">
            <div className="event-copy">
              <strong data-lang-text>{localized(item.title,item.titleEn,language)}</strong>
              <span className="event-role" data-lang-text>{localized(item.role, item.roleEn, language)}</span>
              {localized(item.description, item.descriptionEn, language) !== localized(item.role, item.roleEn, language) && <span data-lang-text>{localized(item.description, item.descriptionEn, language)}</span>}
              {(item.venue || item.venueEn) && <span className="event-venue" data-lang-text>{localized(item.venue || '', item.venueEn, language)}</span>}
            </div>
          </div>
          {destination && <a className="event-project-link" href={destination} target={item.url ? '_blank' : undefined} rel={item.url ? 'noopener noreferrer' : undefined}>
            {linked?.logo ? <img className="event-project-logo" src={linked.logo} alt="" width="28" height="28" loading="lazy" /> : linked ? <span className="event-project-logo brand-icon" style={{ maskImage: 'url(/icons/github.svg)' }} aria-hidden="true" /> : null}
            <span data-lang-text>{linked ? localized(linked.name, linked.nameEn, language) : t.more}</span><span className="event-project-arrow" aria-hidden="true">{item.url ? '↗' : '→'}</span>
          </a>}
        </li>
      })}</ul></div>)}</div></div></section>}
      {interests.length > 0 && <section className="profile-wrap editorial-section" id="interests" data-unfold aria-labelledby="interests-title"><div className="unfold-inner"><SectionHeading id="interests-title" icon="compass">{t.interests}</SectionHeading><ul className="interest-list">{interests.map((item) => <li key={item.id}><Icon name={profileIcon(item.icon)} /><strong data-lang-text>{localized(item.title, item.titleEn, language)}</strong>{localized(item.description, item.descriptionEn, language) && <span data-lang-text>{localized(item.description, item.descriptionEn, language)}</span>}</li>)}</ul></div></section>}

      {homepageUses.length > 0 && <section className="profile-wrap editorial-section uses-section" id="uses" data-unfold aria-labelledby="uses-title"><div className="unfold-inner"><HomeUsesDisclosure homepageUses={homepageUses} uses={uses} language={language} title={t.uses} moreHref={`${language === 'en' ? '/en' : ''}/uses`} moreLabel={t.usesAll} /></div></section>}

      <section className="connect-section" id="connect" data-unfold aria-labelledby="connect-title"><div className="profile-wrap connect-inner unfold-inner"><div><p className="eyebrow" data-lang-text>{t.contact}</p><SectionHeading id="connect-title" icon="mail">{t.connect}</SectionHeading><p data-lang-text>{localized(profile.contactText, profile.contactTextEn, language)}</p></div><div className="connect-actions">{profile.email && <a className="connect-email" href={'mailto:' + profile.email}>{profile.email}<span aria-hidden="true">↗</span></a>}{links.map((item) => item.action === 'copy' ? <button key={item.id} type="button" className="connect-link" onClick={() => void copyUsername(item.username || '')}><span className="connect-platform">{socialIcon(item.icon || item.platform)}<span><strong>{localized(item.label,item.labelEn,language)}</strong><small>{item.username}</small></span></span><span aria-hidden="true">⧉</span></button> : <Outbound key={item.id} href={item.url} className="connect-link"><span className="connect-platform">{socialIcon(item.icon || item.platform)}<span><strong>{localized(item.label, item.labelEn, language)}</strong><small>{item.username || localized(item.description, item.descriptionEn, language)}</small></span></span></Outbound>)}</div></div></section>
    </main>
    {!preview && <footer className="profile-wrap profile-footer"><span>© {profile.name} · {profile.domain}</span><a href="#top" onClick={goTop}>{t.top} ↑</a></footer>}
    {message && <div className="profile-toast" role="status">{message}</div>}
  </div>
}

function HomeUsesDisclosure({ homepageUses, uses, language, title, moreHref, moreLabel }: {
  homepageUses: NonNullable<SiteContent['homepageUses']>; uses: NonNullable<SiteContent['uses']>; language: Language; title: string; moreHref: string; moreLabel: string
}) {
  const { details, expanded, toggle } = useAnimatedDisclosure()
  return <details className="uses-disclosure home-uses-disclosure" ref={details}>
    <summary onClick={toggle} aria-expanded={expanded}><SectionHeading id="uses-title" icon="laptop">{title}</SectionHeading><span className="uses-toggle" aria-hidden="true" /></summary>
    <div className="home-uses-panel" data-disclosure-panel><HomepageTechShowcase homepageUses={homepageUses} uses={uses} language={language} moreHref={moreHref} moreLabel={moreLabel} /></div>
  </details>
}

function ProjectRow({ project, language, t }: { project: Project; language: Language; t: typeof copy[Language] }) {
  const role = localized(project.role, project.roleEn, language).trim()
  const status = project.status ? localized(project.status, project.statusEn, language).trim() : ''
  return <article className={'project-row' + (project.logo ? '' : ' project-row-no-logo')}>
    {project.logo && <img className="project-logo" src={project.logo} alt="" width="52" height="52" loading="lazy" />}
    <div className="project-info"><div className="project-identity"><h3>{localized(project.name, project.nameEn, language)}</h3>{status && <span className="project-status-mobile" data-lang-text>{status}</span>}</div><p className="project-description" data-lang-text>{localized(project.headline, project.headlineEn, language)}</p>{(role || project.period || status) && <div className={'project-meta' + (!role && !project.period ? ' project-meta-status-only' : '')}>{role && <span data-lang-text>{role}</span>}{project.period && <span data-lang-text>{localizedPeriod(project.period,language)}</span>}{status && <span className="project-status-desktop" data-lang-text>{status}</span>}</div>}</div>
    <div className="project-actions">{project.detailEnabled && project.slug ? <a href={`${language === 'en' ? '/en' : ''}/projects/${project.slug}`}>{t.more}<span aria-hidden="true"> →</span></a> : <>{project.serviceUrl && <Outbound href={project.serviceUrl}>{t.open}</Outbound>}{project.github && <Outbound href={project.github}>{t.repository}</Outbound>}</>}</div>
  </article>
}

function SideProject({ project, language, t }: { project: Project; language: Language; t: typeof copy[Language] }) {
  const { details, expanded, toggle } = useAnimatedDisclosure()
  const links = (project.links ?? []).filter((item) => item.published)
  return <details ref={details}>
    <summary aria-expanded={expanded} onClick={toggle}><span>{localized(project.name, project.nameEn, language)}</span><small data-lang-text>{localized(project.headline, project.headlineEn, language)}</small><span className="detail-plus" aria-hidden="true">+</span></summary>
    <div className="side-detail" data-disclosure-panel><div className="side-detail-inner"><p data-lang-text>{localized(project.role, project.roleEn, language)}</p><div className="side-detail-links">{links.map((link) => <Outbound key={link.id} href={link.url}>{localized(link.label, link.labelEn, language)}</Outbound>)}{project.github && <Outbound href={project.github}>{t.repository}</Outbound>}</div></div></div>
  </details>
}
