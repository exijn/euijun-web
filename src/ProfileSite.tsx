import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { SiteContent, Project } from '../shared/content'
import { publicContent } from '../shared/content'
import { copyText, saveVCard, shareProfile } from './contact'
import { useOneTimeReveal } from './motion/useOneTimeReveal'
import { Icon, type IconName } from './components/Icon'

type Language = 'ko' | 'en'
type Theme = 'light' | 'dark' | 'system'
const copy = {
  ko: { skip: '본문으로 바로가기', about: '소개', focus: '관심을 두는 일', now: '요즘', projects: '만든 서비스', side: '작은 프로젝트', journey: '함께한 일', oss: '오픈소스', writing: '글', interests: '관심사', events: '행사와 커뮤니티', uses: '사용하는 개발 환경 및 도구', toc: '목차', connect: '연락하기', menu: '메뉴', close: '메뉴 닫기', portfolio: '포트폴리오 PDF', koreanPdf: '한국어 PDF', open: '열기', repository: '저장소', links: '바로가기', owned: '직접 만든 도구', contributed: '기여한 프로젝트', contact: '연락과 공유', email: '이메일 복사', saved: '이메일을 복사했습니다.', discordCopied: 'Discord 사용자명을 복사했습니다.', copyFailed: '복사하지 못했습니다. 이메일 링크를 사용해 주세요.', save: '연락처 저장', share: '프로필 공유', shared: '공유했습니다.', linkCopied: '프로필 링크를 복사했습니다.', shareFailed: '공유하지 못했습니다. 주소를 직접 복사해 주세요.', theme: '화면 테마', system: '시스템', light: '라이트', dark: '다크', top: '맨 위로', updated: '업데이트', role: '역할', status: '상태', more: '상세 보기', school: '재학', getInTouch: '프로젝트나 오픈소스 이야기를 나누고 싶다면 연락 주세요.' },
  en: { skip: 'Skip to content', about: 'About', focus: 'What I focus on', now: 'Now', projects: 'Services', side: 'Side projects', journey: 'Along the way', oss: 'Open source', writing: 'Writing', interests: 'Interests', events: 'Events & Community', uses: 'Things I use', toc: 'Contents', connect: 'Connect', menu: 'Menu', close: 'Close menu', portfolio: 'Portfolio PDF', koreanPdf: 'Korean PDF', open: 'Open', repository: 'Repository', links: 'Links', owned: 'A tool I built', contributed: 'Contributions', contact: 'Contact and share', email: 'Copy email', saved: 'Email copied.', discordCopied: 'Discord username copied.', copyFailed: 'Could not copy. Please use the email link.', save: 'Save contact', share: 'Share profile', shared: 'Profile shared.', linkCopied: 'Profile link copied.', shareFailed: 'Could not share. Please copy the URL directly.', theme: 'Theme', system: 'System', light: 'Light', dark: 'Dark', top: 'Back to top', updated: 'Updated', role: 'Role', status: 'Status', more: 'View project', school: 'Student', getInTouch: 'Get in touch about projects or open source.' },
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
  useEffect(() => {
    const next = forced ?? theme
    const media = matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      document.documentElement.dataset.theme = next
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'dark' || (next === 'system' && media.matches) ? '#17181b' : '#edeef0')
    }
    sync()
    media.addEventListener('change', sync)
    if (!forced) { try { localStorage.setItem('profile-theme', next) } catch { /* Keep the current page usable. */ } }
    return () => media.removeEventListener('change', sync)
  }, [theme, forced])
  return [theme, setTheme] as const
}

function localized(ko: string, en: string | undefined, language: Language) { return language === 'en' && en ? en : ko }
function profileIcon(name: string | undefined): IconName { return (['code','server','people','layers','branch','terminal','spark'] as string[]).includes(name ?? '') ? name as IconName : 'spark' }
function Outbound({ href, children, className = '' }: { href: string; children: React.ReactNode; className?: string }) { return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<span className="out-arrow" aria-hidden="true">↗</span></a> }

export function Site({ content, preview = false, previewLanguage, previewTheme }: { content: SiteContent; preview?: boolean; previewLanguage?: Language; previewTheme?: Theme }) {
  const publicData = useMemo(() => publicContent(content), [content])
  const { profile } = publicData
  const [language, setLanguage] = useLanguage(previewLanguage)
  const [theme, setTheme] = useTheme(previewTheme)
  const t = copy[language]
  useEffect(() => {
    if (preview) return
    const name = language === 'en' ? profile.englishName : profile.name
    const role = localized(profile.role, profile.roleEn, language)
    const description = `${localized(profile.tagline, profile.taglineEn, language)} ${localized(profile.introduction, profile.introductionEn, language)}`
    const url = profile.website.replace(/\/$/, '') + (language === 'en' ? '/en' : '/')
    document.title = `${name} · ${role}`
    const set = (selector: string, value: string, attribute = 'content') => document.querySelector(selector)?.setAttribute(attribute, value)
    set('meta[name="description"]', description)
    set('meta[property="og:title"]', document.title)
    set('meta[property="og:description"]', description)
    set('meta[property="og:url"]', url)
    set('meta[property="og:locale"]', language === 'en' ? 'en_US' : 'ko_KR')
    set('link[rel="canonical"]', url, 'href')
  }, [language, preview, profile])
  const root = useRef<HTMLDivElement>(null)
  const languageAnchor = useRef<{ id: string; top: number } | null>(null)
  useLayoutEffect(() => {
    const anchor = languageAnchor.current
    languageAnchor.current = null
    if (!anchor) return
    const section = document.getElementById(anchor.id)
    if (section) scrollBy({ top: section.getBoundingClientRect().top - anchor.top, behavior: 'instant' })
  }, [language])
  useOneTimeReveal(root, preview)
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('top')
  const [scrolled, setScrolled] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    const update = () => setScrolled(scrollY > 24)
    update(); addEventListener('scroll', update, { passive: true })
    return () => removeEventListener('scroll', update)
  }, [])
  useEffect(() => { if (!message) return; const timer = setTimeout(() => setMessage(''), 4000); return () => clearTimeout(timer) }, [message])
  const main = publicData.projects.filter((item) => item.category !== 'side')
  const side = publicData.projects.filter((item) => item.category === 'side')
  const activities = publicData.activities
  const now = publicData.now ?? []
  const interests = publicData.interests ?? []
  const events = publicData.events ?? []
  const uses = publicData.uses ?? []
  const owned = publicData.openSource.owned ?? []
  const representative = publicData.openSource.representativeIds ?? []
  const contributions = representative.map((id) => publicData.openSource.contributions.find((item) => item.id === id && item.status === 'merged')).filter((item) => item !== undefined)
  const links = (profile.links ?? []).filter((item) => item.published)
  const nav = useMemo(() => [{ id: 'top', label: language === 'ko' ? '프로필' : 'Profile' }, { id: 'about', label: t.about }, ...(now.length ? [{ id: 'now', label: t.now }] : []), ...(main.length ? [{ id: 'projects', label: t.projects }] : []), ...(activities.length ? [{ id: 'journey', label: t.journey }] : []), ...(side.length ? [{ id: 'side', label: t.side }] : []), ...(owned.length || contributions.length ? [{ id: 'oss', label: t.oss }] : []), ...(events.length ? [{ id: 'events', label: t.events }] : []), ...(interests.length ? [{ id: 'interests', label: t.interests }] : []), ...(uses.length ? [{ id: 'uses', label: t.uses }] : []), { id: 'connect', label: t.connect }], [language, t, now.length, main.length, activities.length, side.length, owned.length, contributions.length, events.length, interests.length, uses.length])
  useEffect(() => {
    const update = () => {
      const line = innerHeight * .32 + 68
      let current = 'top'
      for (const item of nav) { const element = document.getElementById(item.id); if (element && element.getBoundingClientRect().top <= line) current = item.id }
      setActiveSection(current)
    }
    update(); addEventListener('scroll', update, { passive: true }); addEventListener('resize', update)
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update) }
  }, [nav])
  const name = language === 'ko' ? profile.name : profile.englishName
  const otherName = language === 'ko' ? profile.englishName : profile.name
  const profileUrl = profile.website.replace(/\/$/, '') + (language === 'en' ? '/en' : '/')
  const notify = (value: string) => setMessage(value)
  const copyEmail = async () => { try { await copyText(profile.email); notify(t.saved) } catch { notify(t.copyFailed) } }
  const copyUsername = async (username: string) => { try { await copyText(username); notify(t.discordCopied) } catch { notify(language === 'ko' ? '사용자명을 복사하지 못했습니다.' : 'Could not copy username.') } }
  const socialIcon = (platform: string) => platform === 'github' || platform === 'linkedin' || platform === 'instagram' || platform === 'discord' ? <span className="brand-icon" style={{ maskImage: `url(/icons/${platform}.svg)` }} aria-hidden="true" /> : <Icon name="mail" />
  const share = async () => { try { const result = await shareProfile(name, profileUrl); if (result === 'shared') notify(t.shared); if (result === 'copied') notify(t.linkCopied) } catch { notify(t.shareFailed) } }
  const switchTo = (next: Language) => {
    if (next !== language && scrollY > 24) {
      const readingLine = innerHeight * .35
      const sections = [...(root.current?.querySelectorAll<HTMLElement>('[data-unfold]') ?? [])]
      const section = sections.find((item) => { const rect = item.getBoundingClientRect(); return rect.top <= readingLine && rect.bottom >= readingLine })
      if (section) languageAnchor.current = { id: section.id, top: section.getBoundingClientRect().top }
    }
    setLanguage(next)
    setMenuOpen(false)
  }

  return <div className="profile-site" ref={root}>
    {!preview && <a className="profile-skip" href="#main">{t.skip}</a>}
    {!preview && <header className={'profile-header assembly-header' + (scrolled ? ' is-scrolled' : '')}>
      <div className="profile-wrap header-inner">
        <a className="header-name" href="#top" aria-label={`${name}, ${t.top}`}>{name}</a>
        <nav className="desktop-nav" aria-label={t.menu}><a href="#about">{t.about}</a><a href="#projects">{t.projects}</a><a href="#connect">{t.connect}</a></nav>
        <div className="header-controls">
          <div className="language-control" aria-label={language === 'ko' ? '언어 선택' : 'Language'}><button type="button" className={language === 'ko' ? 'active' : ''} aria-pressed={language === 'ko'} onClick={() => switchTo('ko')}>KO</button><button type="button" className={language === 'en' ? 'active' : ''} aria-pressed={language === 'en'} onClick={() => switchTo('en')}>EN</button></div>
          <label className="theme-control"><span className="sr-only">{t.theme}</span><select aria-label={t.theme} value={theme} onChange={(event) => setTheme(event.target.value as Theme)}><option value="system">{t.system}</option><option value="light">{t.light}</option><option value="dark">{t.dark}</option></select></label>
          <button className="mobile-menu-button" type="button" aria-label={menuOpen ? t.close : t.toc} aria-expanded={menuOpen} aria-controls="profile-mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? '×' : '☷'}</button>
        </div>
      </div>
      {menuOpen && <nav className="mobile-nav" id="profile-mobile-menu" aria-label={t.toc}>{nav.map((item) => <a key={item.id} href={'#' + item.id} aria-current={activeSection === item.id ? 'location' : undefined} onClick={() => setMenuOpen(false)}>{item.label}</a>)}</nav>}
    </header>}
    {!preview && <nav className="profile-toc" aria-label={t.toc} tabIndex={0}>{nav.map((item) => <a key={item.id} href={'#' + item.id} aria-label={item.label} aria-current={activeSection === item.id ? 'location' : undefined}><span className="toc-mark" aria-hidden="true"/><span className="toc-label">{item.label}</span></a>)}</nav>}

    <main id="main" tabIndex={-1}>
      <section className="profile-wrap hero-section" id="top" aria-labelledby="profile-name">
        <div className="hero-card assembly-card">
          {profile.photo.image && <div className="portrait-motion"><div className="portrait-frame assembly assembly-photo"><img src={profile.photo.image} alt={localized(profile.photo.alt, profile.photo.altEn, language)} width="360" height="480" fetchPriority="high" /></div></div>}
          <div className="hero-copy">
            <p className="eyebrow assembly assembly-1">{localized(profile.school, profile.schoolEn, language)} <span aria-hidden="true">/</span> {t.school}</p>
            <h1 id="profile-name" className="name-reveal"><span className="name-mask">{name}</span></h1>
            <p className="secondary-name"><span className="assembly assembly-3">{otherName}</span></p>
            <p className="hero-role"><span className="assembly assembly-3">{localized(profile.role, profile.roleEn, language)}</span></p>
            <p className="hero-intro"><span className="assembly assembly-4">{localized(profile.tagline, profile.taglineEn, language)}</span></p>
            <div className="hero-links">
              {links.map((link) => link.action === 'copy' ? <button key={link.id} type="button" className="hero-social social-icon-button" aria-label={`${localized(link.label, link.labelEn, language)}: ${link.username} ${language === 'ko' ? '복사' : 'copy'}`} onClick={() => void copyUsername(link.username || '')}>{socialIcon(link.icon || link.platform)}</button> : <a key={link.id} className="hero-social social-icon-button" href={link.url} target="_blank" rel="noopener noreferrer" aria-label={localized(link.label, link.labelEn, language)}>{socialIcon(link.icon || link.platform)}</a>)}
              {profile.email && <a className="hero-social social-icon-button" href={'mailto:' + profile.email} aria-label={language === 'ko' ? '이메일' : 'Email'}>{socialIcon('email')}</a>}
            </div>
          </div>
        </div>
        <div className="quick-actions">
          {profile.portfolio.url && <span className="quick-action-motion portfolio-motion"><Outbound href={profile.portfolio.url} className="quick-portfolio"><span>{t.portfolio}<small>PDF · {t.koreanPdf}{profile.portfolio.updatedAt ? ` · ${profile.portfolio.updatedAt}` : ''}</small></span></Outbound></span>}
          {profile.email && <span className="quick-action-motion"><button type="button" onClick={() => void copyEmail()}>{t.email}<span aria-hidden="true">↗</span></button></span>}
          <span className="quick-action-motion"><button type="button" onClick={() => saveVCard(profile)}>{t.save}<span aria-hidden="true">↓</span></button></span>
          <span className="quick-action-motion"><button type="button" onClick={() => void share()}>{t.share}<span aria-hidden="true">↗</span></button></span>
        </div>
      </section>

      <section className="profile-wrap editorial-section about-section" id="about" data-unfold aria-labelledby="about-title">
        <div className="section-label"><span>{t.about}</span></div>
        <div className="about-content unfold-inner"><h2 id="about-title">{localized(publicData.about?.heading || t.focus, publicData.about?.headingEn, language)}</h2><p>{localized(publicData.about?.introduction || profile.introduction, publicData.about?.introductionEn, language)}</p>{publicData.about && <><div className="identity-list">{publicData.about.identity.map((item) => <div key={item.id}><Icon name={profileIcon(item.icon)} /><strong>{localized(item.title,item.titleEn,language)}</strong><span>{localized(item.description,item.descriptionEn,language)}</span></div>)}</div><div className="leadership-list">{publicData.about.leadership.map((item) => <p key={item.id}><strong>{localized(item.title,item.titleEn,language)}</strong><span>{localized(item.description,item.descriptionEn,language)}</span></p>)}</div></>}</div>
      </section>

      {now.length > 0 && <section className="profile-wrap editorial-section" id="now" data-unfold aria-labelledby="now-title"><div className="section-label"><span>{t.now}</span>{publicData.nowUpdatedAt && <small>{t.updated} {publicData.nowUpdatedAt}</small>}</div><div className="unfold-inner"><h2 id="now-title">{t.now}</h2><ul className="now-list">{now.map((item) => <li key={item.id}><strong>{localized(item.title, item.titleEn, language)}</strong>{localized(item.description, item.descriptionEn, language) && <span>{localized(item.description, item.descriptionEn, language)}</span>}</li>)}</ul></div></section>}

      {main.length > 0 && <section className="profile-wrap editorial-section projects-section" id="projects" data-unfold aria-labelledby="projects-title">
        <div className="section-label"><span>{t.projects}</span></div>
        <div className="unfold-inner"><h2 id="projects-title">{t.projects}</h2><div className="project-list">{main.map((project, index) => <ProjectRow key={project.id} project={project} index={index} language={language} t={t} />)}</div></div>
      </section>}

      {activities.length > 0 && <section className="profile-wrap editorial-section journey-section" id="journey" data-unfold aria-labelledby="journey-title"><div className="section-label"><span>{t.journey}</span></div><div className="unfold-inner"><h2 id="journey-title">{t.journey}</h2><ol className="journey-list">{activities.map((item) => <li key={item.id}><span className="journey-date">{item.period}</span><div className="journey-copy"><strong>{localized(item.title, item.titleEn, language)}</strong>{localized(item.description, item.descriptionEn, language) && <p>{localized(item.description, item.descriptionEn, language)}</p>}</div></li>)}</ol></div></section>}

      {side.length > 0 && <section className="profile-wrap editorial-section side-section" id="side" data-unfold aria-labelledby="side-title"><div className="section-label"><span>{t.side}</span></div><div className="unfold-inner"><h2 id="side-title">{t.side}</h2><div className="side-list">{side.map((project) => <SideProject key={project.id} project={project} language={language} t={t} />)}</div></div></section>}

      {(owned.length > 0 || contributions.length > 0) && <section className="profile-wrap editorial-section oss-section" id="oss" data-unfold aria-labelledby="oss-title"><div className="section-label"><span>{t.oss}</span></div><div className="unfold-inner"><h2 id="oss-title">{t.oss}</h2>{owned.map((item) => <div key={item.id} className="owned-oss"><span><small>{t.owned}</small><strong>{item.name}</strong><span>{localized(item.description, item.descriptionEn, language)}</span></span><div className="owned-links"><Outbound href={item.url}>GitHub</Outbound>{item.links?.map((link) => <Outbound key={link.id} href={link.url}>{localized(link.label,link.labelEn,language)}</Outbound>)}</div></div>)}{contributions.length > 0 && <div className="contributions"><h3>{publicData.openSource.displayThreshold} <span>{language === 'ko' ? '외부 오픈소스 병합 기여' : 'Merged Open Source Contributions'}</span></h3><ul>{contributions.map((item) => <li key={item.id}><Outbound href={item.url}><strong>{item.name}</strong><span>{localized(item.description, item.descriptionEn, language)}</span></Outbound></li>)}</ul><Outbound href={profile.github}>{language === 'ko' ? 'GitHub에서 더 보기' : 'More on GitHub'}</Outbound></div>}</div></section>}

      {events.length > 0 && <section className="profile-wrap editorial-section" id="events" data-unfold aria-labelledby="events-title"><div className="section-label"><span>{t.events}</span></div><div className="unfold-inner"><h2 id="events-title">{t.events}</h2><div className="event-years">{[...new Set(events.map((item) => item.year))].sort((a,b) => b-a).map((year) => <div key={year}><h3>{year}</h3><ul className="event-list">{events.filter((item) => item.year === year).map((item) => <li key={item.id}>{item.image && <img src={item.image} alt={localized(item.imageAlt || item.title,item.imageAltEn,language)} loading="lazy" />}<strong>{localized(item.title,item.titleEn,language)}</strong><span>{localized(item.description,item.descriptionEn,language)}</span>{item.url && <Outbound href={item.url}>{t.more}</Outbound>}</li>)}</ul></div>)}</div></div></section>}
      {interests.length > 0 && <section className="profile-wrap editorial-section" id="interests" data-unfold aria-labelledby="interests-title"><div className="section-label"><span>{t.interests}</span></div><div className="unfold-inner"><h2 id="interests-title">{t.interests}</h2><ul className="interest-list">{interests.map((item) => <li key={item.id}><Icon name={profileIcon(item.icon)} /><strong>{localized(item.title, item.titleEn, language)}</strong>{localized(item.description, item.descriptionEn, language) && <span>{localized(item.description, item.descriptionEn, language)}</span>}</li>)}</ul></div></section>}

      {uses.length > 0 && <section className="profile-wrap editorial-section" id="uses" data-unfold aria-labelledby="uses-title"><div className="section-label"><span>{t.uses}</span></div><div className="unfold-inner"><details className="uses-disclosure"><summary id="uses-title">{t.uses}<span aria-hidden="true">+</span></summary><dl>{uses.map((item) => <div key={item.id}><dt>{localized(item.name,item.nameEn,language)}</dt><dd>{item.items.join(' · ')}</dd></div>)}</dl></details></div></section>}

      <section className="connect-section" id="connect" data-unfold aria-labelledby="connect-title"><div className="profile-wrap connect-inner unfold-inner"><div><p className="eyebrow">{t.contact}</p><h2 id="connect-title">{t.connect}</h2><p>{localized(profile.contactText, profile.contactTextEn, language)}</p></div><div className="connect-actions">{profile.email && <a className="connect-email" href={'mailto:' + profile.email}>{profile.email}<span aria-hidden="true">↗</span></a>}{links.map((item) => item.action === 'copy' ? <button key={item.id} type="button" className="connect-link" onClick={() => void copyUsername(item.username || '')}><span><strong>{localized(item.label,item.labelEn,language)}</strong><small>{item.username}</small></span><span aria-hidden="true">⧉</span></button> : <Outbound key={item.id} href={item.url} className="connect-link"><span><strong>{localized(item.label, item.labelEn, language)}</strong><small>{item.username || localized(item.description, item.descriptionEn, language)}</small></span></Outbound>)}</div></div></section>
    </main>
    {!preview && <footer className="profile-wrap profile-footer"><span>© {profile.name} · {profile.domain}</span><a href="#top">{t.top} ↑</a></footer>}
    {message && <div className="profile-toast" role="status">{message}</div>}
  </div>
}

function ProjectRow({ project, index, language, t }: { project: Project; index: number; language: Language; t: typeof copy[Language] }) {
  return <article className="project-row" style={{ '--row-index': index } as React.CSSProperties}>
    <div className="project-heading">{project.logo && <img className="project-logo" src={project.logo} alt="" width="52" height="52" loading="lazy" />}<span className="project-index">{String(index + 1).padStart(2, '0')}</span><h3>{project.name}</h3></div>
    <div className="project-info"><p>{localized(project.headline, project.headlineEn, language)}</p><div className="project-meta"><span>{localized(project.role, project.roleEn, language)}</span>{project.period && <span>{project.period}</span>}{project.status && <span>{localized(project.status, project.statusEn, language)}</span>}</div></div>
    <div className="project-actions">{project.detailEnabled && project.slug ? <a href={`${language === 'en' ? '/en' : ''}/projects/${project.slug}`}>{t.more}<span aria-hidden="true"> →</span></a> : <>{project.serviceUrl && <Outbound href={project.serviceUrl}>{t.open}</Outbound>}{project.github && <Outbound href={project.github}>{t.repository}</Outbound>}</>}</div>
  </article>
}

function SideProject({ project, language, t }: { project: Project; language: Language; t: typeof copy[Language] }) {
  const details = useRef<HTMLDetailsElement>(null)
  const animation = useRef<Animation | null>(null)
  const [expanded, setExpanded] = useState(false)
  useEffect(() => () => animation.current?.cancel(), [])
  const toggle = (event: React.MouseEvent<HTMLElement>) => {
    event.preventDefault()
    const element = details.current
    const panel = element?.querySelector<HTMLElement>('.side-detail')
    if (!element || !panel) return
    const opening = !expanded
    const currentHeight = element.open ? panel.getBoundingClientRect().height : 0
    animation.current?.cancel()
    setExpanded(opening)
    element.open = true
    const finish = () => {
      if (!opening) element.open = false
      panel.style.overflow = ''
      element.dispatchEvent(new Event('profile-layout-change', { bubbles: true }))
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !panel.animate) { finish(); return }
    panel.style.overflow = 'hidden'
    const targetHeight = panel.scrollHeight
    const motion = panel.animate([
      { height: `${currentHeight}px`, opacity: opening ? .45 : 1 },
      { height: `${opening ? targetHeight : 0}px`, opacity: opening ? 1 : .45 },
    ], { duration: 320, easing: 'cubic-bezier(.2,.75,.2,1)' })
    animation.current = motion
    motion.onfinish = () => { if (animation.current === motion) { animation.current = null; finish() } }
  }
  return <details ref={details}>
    <summary aria-expanded={expanded} onClick={toggle}><span>{project.name}</span><small>{localized(project.headline, project.headlineEn, language)}</small><span className="detail-plus" aria-hidden="true">+</span></summary>
    <div className="side-detail"><p>{localized(project.role, project.roleEn, language)}</p>{project.github && <Outbound href={project.github}>{t.repository}</Outbound>}</div>
  </details>
}
