import { useEffect, useState } from 'react'
import type { Project, SiteContent } from '../shared/content'
import { publicContent } from '../shared/content'
import { Icon, type IconName } from './components/Icon'
import { ThemeSelector, type ThemeChoice } from './components/ThemeSelector'
import { useLanguageTransition } from './motion/useLanguageTransition'

type Language = 'ko' | 'en'
const localized = (ko: string, en: string | undefined, language: Language) => language === 'en' && en ? en : ko
const labels = {
  ko: { back: '모든 프로젝트', role: '역할', period: '참여 기간', team: '팀 규모', status: '상태', platforms: '지원 플랫폼', overview: '서비스 소개', background: '개발 배경', features: '주요 기능', technology: '기술', media: '서비스 화면', links: '바로가기', previous: '이전 프로젝트', next: '다음 프로젝트', notFound: '프로젝트를 찾을 수 없습니다.', home: '홈으로', theme: '화면 테마', system: '시스템', light: '라이트', dark: '다크', placeholder: '실제 서비스 이미지 준비 중' },
  en: { back: 'All projects', role: 'Role', period: 'Participation', team: 'Team size', status: 'Status', platforms: 'Platforms', overview: 'Overview', background: 'Background', features: 'Features', technology: 'Technology', media: 'Screenshots', links: 'Links', previous: 'Previous project', next: 'Next project', notFound: 'Project not found.', home: 'Back home', theme: 'Theme', system: 'System', light: 'Light', dark: 'Dark', placeholder: 'Service images coming later' },
}
const platformName: Record<string, string> = { web: 'Web', android: 'Android', ios: 'iOS', desktop: 'Desktop', robot: 'Robot', other: 'Other' }
const linkName: Record<string, string> = { website: 'Website', 'app-store': 'App Store', 'google-play': 'Google Play', 'github-server': 'GitHub · Server', 'github-web': 'GitHub · Web', 'github-app': 'GitHub · App', 'github-agent': 'GitHub · Agent', 'github-other': 'GitHub', documentation: 'Documentation', demo: 'Demo', other: 'Link' }
const featureIcons = new Set<IconName>(['code', 'server', 'people', 'layers', 'branch', 'terminal', 'spark', 'link', 'doc'])
const outbound = (url: string, label: string, key: string) => <a key={key} href={url} target="_blank" rel="noopener noreferrer"><span data-lang-text>{label}</span><span aria-hidden="true">↗</span></a>

export function ProjectDetail({ content, slug, preview = false, previewLanguage, previewTheme }: { content: SiteContent; slug: string; preview?: boolean; previewLanguage?: Language; previewTheme?: 'light' | 'dark' }) {
  const data = preview ? content : publicContent(content)
  const [internalLanguage, setLanguage] = useState<Language>(location.pathname.startsWith('/en') ? 'en' : 'ko')
  const [internalTheme, setTheme] = useState<ThemeChoice>(() => { const saved = localStorage.getItem('profile-theme'); return saved === 'light' || saved === 'dark' ? saved : 'system' })
  const language = previewLanguage ?? internalLanguage
  const theme = previewTheme ?? internalTheme
  const languageMotion = useLanguageTransition(language, (next) => {
    if (!preview) {
      history.pushState(null, '', `${next === 'en' ? '/en' : ''}/projects/${slug}`)
      try { localStorage.setItem('profile-language', next) } catch { /* Navigation remains available. */ }
    }
    setLanguage(next)
  }, preview)
  useEffect(() => {
    if (preview) return
    const sync = () => setLanguage(location.pathname.startsWith('/en/') ? 'en' : 'ko')
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [preview])
  useEffect(() => {
    if (preview) { document.documentElement.dataset.theme = theme; return }
    document.documentElement.lang = language
    document.documentElement.dataset.theme = theme
    localStorage.setItem('profile-theme', theme)
    const media = matchMedia('(prefers-color-scheme: dark)')
    const update = () => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' || theme === 'system' && media.matches ? '#17181b' : '#edeef0')
    update(); media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [language, theme, preview])
  const project = data.projects.find((item) => item.slug === slug && item.detailEnabled)
  useEffect(() => {
    if (preview || !project) return
    const name = language === 'en' ? data.profile.englishName : data.profile.name
    const description = language === 'en' ? project.headlineEn || project.headline : project.headline
    const canonical = data.profile.website.replace(/\/$/, '') + `${language === 'en' ? '/en' : ''}/projects/${slug}`
    document.title = `${project.name} · ${name}`
    const set = (selector: string, value: string, attribute = 'content') => document.querySelector(selector)?.setAttribute(attribute, value)
    set('meta[name="description"]', description)
    set('meta[property="og:title"]', document.title)
    set('meta[property="og:description"]', description)
    set('meta[property="og:url"]', canonical)
    set('meta[property="og:locale"]', language === 'en' ? 'en_US' : 'ko_KR')
    set('link[rel="canonical"]', canonical, 'href')
  }, [language, data.profile.website, data.profile.name, data.profile.englishName, preview, project, slug])
  const home = language === 'en' ? '/en' : '/'
  const route = (item: Project) => `${language === 'en' ? '/en' : ''}/projects/${item.slug}`
  const t = labels[language]
  if (!project) return <div className="profile-site"><main className="profile-wrap project-not-found"><h1>{t.notFound}</h1><a href={home}>{t.home}</a></main></div>
  const projects = data.projects.filter((item) => item.category !== 'side' && item.detailEnabled && item.slug)
  const index = projects.findIndex((item) => item.id === project.id)
  const links = [project.serviceUrl && outbound(project.serviceUrl, 'Website', 'service'), project.github && outbound(project.github, 'GitHub', 'github'), ...(project.links ?? []).map((item) => outbound(item.url, localized(item.label, item.labelEn, language) || linkName[item.type], item.id)), project.demoVideoUrl && outbound(project.demoVideoUrl, 'Demo video', 'video')].filter(Boolean)
  return <div className="profile-site project-site" data-language-phase={languageMotion.phase}>
    {!preview && <a className="profile-skip" href="#project-main">{language === 'en' ? 'Skip to project' : '프로젝트 본문으로'}</a>}
    <header className="profile-header"><div className="profile-wrap header-inner"><a className="header-name" href={home}><span data-lang-text>{language === 'en' ? data.profile.englishName : data.profile.name}</span></a><div className="header-controls"><div className="language-control" aria-label={language === 'en' ? 'Language' : '언어 선택'}>{(['ko','en'] as const).map((item) => <button key={item} type="button" className={language === item ? 'active' : ''} aria-pressed={language === item} lang={item} onClick={() => languageMotion.change(item)}>{item.toUpperCase()}</button>)}</div><ThemeSelector value={theme} onChange={setTheme} language={language} /></div></div></header>
    <main id="project-main" className="profile-wrap project-detail-main">
      <a className="project-back" data-lang-text href={home + '#projects'}>← {t.back}</a>
      <div className="project-detail-heading"><img src={project.logo || `/images/projects/${slug}-logo.png`} alt={language === 'en' ? project.logoAltEn || `${project.name} placeholder logo` : project.logoAlt || `${project.name} 임시 로고`} width="100" height="100" /><div><p className="eyebrow" data-lang-text>{localized(project.status, project.statusEn, language)}</p><h1>{project.name}</h1><p data-lang-text>{localized(project.headline, project.headlineEn, language)}</p></div></div>
      <figure className="project-mockup"><img src={project.mockup || `/images/projects/${slug}-mockup.png`} alt={language === 'en' ? project.mockupAltEn || `${project.name} placeholder service image` : project.mockupAlt || `${project.name} 임시 서비스 이미지`} width="1920" height="1080" /><figcaption data-lang-text>{t.placeholder}</figcaption></figure>
      {links.length > 0 && <nav className="project-external" aria-label={t.links}>{links}</nav>}
      <dl className="project-facts">{[[t.role, localized(project.role, project.roleEn, language)], [t.status, localized(project.status, project.statusEn, language)], [t.period, project.period], [t.team, language === 'en' ? project.teamSizeEn : project.teamSize || project.team], [t.platforms, project.platforms?.map((item) => platformName[item]).join(' · ')]].filter(([,value]) => Boolean(value)).map(([key,value]) => <div key={key}><dt data-lang-text>{key}</dt><dd data-lang-text>{value}</dd></div>)}</dl>
      {(project.overview || project.overviewEn) && <section className="project-detail-section" id="overview"><h2 data-lang-text>{t.overview}</h2><p data-lang-text>{localized(project.overview || '', project.overviewEn, language)}</p></section>}
      {(project.background || project.backgroundEn) && <section className="project-detail-section"><h2 data-lang-text>{t.background}</h2><p data-lang-text>{localized(project.background || '', project.backgroundEn, language)}</p></section>}
      {!!project.features?.length && <section className="project-detail-section"><h2 data-lang-text>{t.features}</h2><ul className="detail-feature-list">{project.features.map((item) => <li key={item.id}>{item.icon && featureIcons.has(item.icon as IconName) && <Icon name={item.icon as IconName} />}<strong data-lang-text>{localized(item.title, item.titleEn, language)}</strong>{item.status && <small>{localized(item.status, item.statusEn, language)}</small>}<p data-lang-text>{localized(item.description, item.descriptionEn, language)}</p>{item.image && <img src={item.image} alt={language === 'en' ? item.imageAltEn || item.titleEn : item.imageAlt || item.title} loading="lazy" />}</li>)}</ul></section>}
      {!!project.technologies.length && <section className="project-detail-section"><h2 data-lang-text>{t.technology}</h2><p>{project.technologies.join(' · ')}</p></section>}
      {!!(project.media?.length || project.screenshots.length) && <section className="project-detail-section"><h2 data-lang-text>{t.media}</h2><div className="detail-media-list">{project.media?.map((item) => <figure key={item.id}><img src={item.image} alt={language === 'en' ? item.altEn || `${project.name} service screenshot` : item.alt} loading="lazy" /><figcaption>{localized(item.caption, item.captionEn, language)}</figcaption></figure>)}{project.screenshots.map((item) => <figure key={item.id}><img src={item.image} alt={language === 'en' ? `${project.name} service screenshot` : item.alt} loading="lazy" />{item.caption && <figcaption>{language === 'en' ? project.name : item.caption}</figcaption>}</figure>)}</div></section>}
      <nav className="project-pagination" aria-label={t.back} data-lang-text>{index > 0 && <a href={route(projects[index - 1])}>← {t.previous}<strong>{projects[index - 1].name}</strong></a>}<a href={home + '#projects'}>{t.back}</a>{index >= 0 && index < projects.length - 1 && <a href={route(projects[index + 1])}>{t.next} →<strong>{projects[index + 1].name}</strong></a>}</nav>
    </main>
  </div>
}
