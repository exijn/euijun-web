import { useEffect, useRef, useState } from 'react'
import type { Project, SiteContent } from '../shared/content'
import { localizedPeriod, publicContent } from '../shared/content'
import { resolveMetadata } from '../shared/metadata'
import { Icon, type IconName } from './components/Icon'
import { ThemeSelector, type ThemeChoice } from './components/ThemeSelector'
import { useLanguageTransition } from './motion/useLanguageTransition'
import { useHeaderVisibility } from './motion/useHeaderVisibility'
import { applyTheme } from './motion/applyTheme'
import { ProjectTechnologyList } from './components/Technology'

type Language = 'ko' | 'en'
const localized = (ko: string, en: string | undefined, language: Language) => language === 'en' && en ? en : ko
const labels = {
  ko: { back: '모든 프로젝트', role: '역할', period: '참여 기간', team: '팀 규모', status: '상태', platforms: '지원 플랫폼', overview: '서비스 소개', background: '개발 배경', features: '주요 기능', technology: '기술', media: '서비스 화면', links: '관련 링크', previous: '이전 프로젝트', next: '다음 프로젝트', notFound: '프로젝트를 찾을 수 없습니다.', home: '홈으로', placeholder: '실제 서비스 이미지 준비 중', audience: '이용 대상', organization: '개발 조직', start: '개발·기획 시작', release: '출시', composition: '팀 구성', scale: '이용 현황', operation: '운영과 개발', highlights: '서비스 특징', future: '앞으로의 방향' },
  en: { back: 'All projects', role: 'Role', period: 'Participation', team: 'Team size', status: 'Status', platforms: 'Platforms', overview: 'Overview', background: 'Background', features: 'Features', technology: 'Technology', media: 'Screenshots', links: 'Related links', previous: 'Previous project', next: 'Next project', notFound: 'Project not found.', home: 'Back home', placeholder: 'Service images coming later', audience: 'Audience', organization: 'Team', start: 'Development / planning start', release: 'Release', composition: 'Team composition', scale: 'Service reach', operation: 'Development and operation', highlights: 'What makes it distinct', future: 'Future direction' },
}
const platformName: Record<string, string> = { web: 'Web', android: 'Android', ios: 'iOS', desktop: 'Desktop', robot: 'Robot', other: 'Other' }
const featureIcons = new Set<IconName>(['code', 'server', 'people', 'layers', 'branch', 'terminal', 'spark', 'link', 'doc', 'activity', 'compass', 'clock', 'mail'])
const outbound = (url: string, label: string, key: string, type: string) => <a key={key} href={url} target="_blank" rel="noopener noreferrer">
  {type === 'website' ? <Icon name="globe" /> : type === 'app-store' || type === 'google-play' ? <img src={`/images/technologies/${type === 'app-store' ? 'apple' : 'googleplay'}.svg`} alt="" width="19" height="19" /> : <img src="/icons/github.svg" alt="" width="18" height="18" />}
  <span data-lang-text>{label}</span><Icon name="external" />
</a>

export function ProjectDetail({ content, slug, preview = false, previewLanguage, previewTheme }: { content: SiteContent; slug: string; preview?: boolean; previewLanguage?: Language; previewTheme?: 'light' | 'dark' }) {
  const data = preview ? content : publicContent(content)
  const fromEvents = !preview && new URLSearchParams(location.search).get('from') === 'events'
  const requestedEvent = !preview ? new URLSearchParams(location.search).get('event') : null
  const eventId = fromEvents ? data.events?.find((item) => item.id === requestedEvent && !item.url && item.project && data.projects.some((candidate) => candidate.id === item.project && candidate.detailEnabled && candidate.slug))?.id : undefined
  const contextQuery = fromEvents ? `?from=events${eventId ? `&event=${encodeURIComponent(eventId)}` : ''}` : ''
  const [internalLanguage, setLanguage] = useState<Language>(location.pathname.startsWith('/en') ? 'en' : 'ko')
  const [internalTheme, setTheme] = useState<ThemeChoice>(() => { const saved = localStorage.getItem('profile-theme'); return saved === 'light' || saved === 'dark' ? saved : 'system' })
  const language = previewLanguage ?? internalLanguage
  const theme = previewTheme ?? internalTheme
  const { headerRef, scrolled, headerHidden, suspendHeaderScroll } = useHeaderVisibility(preview)
  const languageMotion = useLanguageTransition(language, (next) => {
    if (!preview) {
      history.pushState(null, '', `${next === 'en' ? '/en' : ''}/projects/${slug}${contextQuery}`)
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
    localStorage.setItem('profile-theme', theme)
  }, [language, theme, preview])
  useEffect(() => {
    if (preview || theme !== 'system') return
    const media = matchMedia('(prefers-color-scheme: dark)')
    const sync = () => applyTheme('system', { animate: false })
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [theme, preview])
  const project = data.projects.find((item) => item.slug === slug && item.detailEnabled)
  useEffect(() => {
    if (preview || !project) return
    const resolved = resolveMetadata(data.profile, language, project)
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
  }, [language, data.profile, preview, project])
  const home = language === 'en' ? '/en' : '/'
  const returnUrl = home + (fromEvents ? eventId ? `#event-${eventId}` : '#events' : '#projects')
  const returnLabel = fromEvents ? (language === 'en' ? 'Back to Events & Community' : '행사와 커뮤니티로 돌아가기') : labels[language].back
  const route = (item: Project) => `${language === 'en' ? '/en' : ''}/projects/${item.slug}${contextQuery}`
  const t = labels[language]
  if (!project) return <div className="profile-site"><main className="profile-wrap project-not-found"><h1>{t.notFound}</h1><a href={home}>{t.back}</a></main></div>
  const projects = data.projects.filter((item) => item.category !== 'side' && item.detailEnabled && item.slug)
  const index = projects.findIndex((item) => item.id === project.id)
  const registeredLinks = [
    ...(project.links ?? []),
    ...(project.serviceUrl ? [{ id: 'legacy-service', type: 'website', label: '웹 서비스', labelEn: 'Website', url: project.serviceUrl }] : []),
    ...(project.github ? [{ id: 'legacy-github', type: 'github-other', label: 'GitHub', labelEn: 'GitHub', url: project.github }] : []),
    ...(project.demoVideoUrl ? [{ id: 'legacy-demo', type: 'demo', label: '시연 영상', labelEn: 'Demo video', url: project.demoVideoUrl }] : []),
  ].filter((item, index, list) => list.findIndex((other) => other.url === item.url) === index)
  const primaryLinks = registeredLinks.filter((item) => ['website', 'app-store', 'google-play'].includes(item.type) && item.type !== 'historical')
    .sort((a, b) => ['website', 'app-store', 'google-play'].indexOf(a.type) - ['website', 'app-store', 'google-play'].indexOf(b.type))
  const relatedLinks = registeredLinks.filter((item) => item.type === 'organization' || item.type.startsWith('github-'))
  const name = localized(project.name, project.nameEn, language)
  const audience = localized(project.targetAudience || '', project.targetAudienceEn, language)
  const platforms = project.platforms?.map((item) => item === 'other' && slug === 'goms' ? 'Discord Bot' : platformName[item]).join(' · ') || ''
  // E. Development and operation: background, team, role, participation period, release history, operating characteristics.
  const factRows = [
    [t.role, localized(project.role, project.roleEn, language)],
    [t.period, localizedPeriod(project.period || '', language)],
    [t.team, localized(project.teamSize || project.team, project.teamSizeEn, language)],
    [t.organization, localized(project.organization || '', project.organizationEn, language)],
    [t.start, localized(project.developmentStart || '', project.developmentStartEn, language)],
    [t.release, localized(project.releasePeriod || '', project.releasePeriodEn, language)],
  ].filter(([, value]) => Boolean(value))
  return <div className="profile-site project-site" data-language-phase={languageMotion.phase}>
    {!preview && <a className="profile-skip" href="#project-main">{language === 'en' ? 'Skip to project' : '프로젝트 본문으로'}</a>}
    <header ref={headerRef} className={'profile-header assembly-header' + (scrolled ? ' is-scrolled' : '') + (headerHidden ? ' is-hidden' : '')}><div className="profile-wrap header-inner"><a className="project-header-home" href={returnUrl}><span aria-hidden="true">←</span><span data-lang-text>{returnLabel}</span></a><div className="header-controls"><div className="language-control" aria-label={language === 'en' ? 'Language' : '언어 선택'}>{(['ko','en'] as const).map((item) => <button key={item} type="button" className={language === item ? 'active' : ''} aria-pressed={language === item} lang={item} onClick={() => { if (item !== language) suspendHeaderScroll(true); languageMotion.change(item) }}>{item.toUpperCase()}</button>)}</div><ThemeSelector value={theme} onChange={setTheme} language={language} /></div></div></header>
    <main id="project-main" className="profile-wrap project-detail-main">
      {/* The page's first visual element is the representative image. The h1 remains the first heading. */}
      <figure className="project-mockup-frame">
        <div className={'project-mockup' + (slug === 'poppy' ? ' project-mockup-cover' : '')}><img src={project.mockup || `/images/projects/${slug}-mockup.png`} alt={language === 'en' ? project.mockupAltEn || `${name} service image` : project.mockupAlt || `${name} 서비스 이미지`} width="1920" height="1080" /></div>
        {project.mockupKind !== 'real' && <figcaption className="project-mockup-caption" data-lang-text>{t.placeholder}</figcaption>}
      </figure>
      {primaryLinks.length > 0 && <nav className="project-external" aria-label={language === 'ko' ? '서비스 이용' : 'Access the service'}>{primaryLinks.map((item) => outbound(item.url, item.type === 'website' && slug === 'gsmsv' ? language === 'ko' ? '운영 중인 V1 웹사이트' : 'Current V1 website' : localized(item.label, item.labelEn, language), item.id, item.type))}</nav>}
      <div className="project-detail-heading"><img src={project.logo || `/images/projects/${slug}-logo.png`} alt={language === 'en' ? project.logoAltEn || `${name} logo` : project.logoAlt || `${name} 로고`} width="100" height="100" /><div><p className="eyebrow" data-lang-text>{localized(project.status, project.statusEn, language)}</p><h1>{name}</h1><p data-lang-text>{localized(project.headline, project.headlineEn, language)}</p>{platforms && <p className="project-platforms" data-lang-text>{platforms}</p>}</div></div>
      <nav className="project-quick-nav" aria-label={language === 'ko' ? '프로젝트 이동' : 'Project navigation'}>
        <div>{index > 0 && <a href={route(projects[index - 1])} aria-label={`${t.previous}: ${localized(projects[index - 1].name, projects[index - 1].nameEn, language)}`}><span aria-hidden="true">←</span><span>{language === 'ko' ? '이전' : 'Previous'}</span><strong>{localized(projects[index - 1].name, projects[index - 1].nameEn, language)}</strong></a>}</div>
        <span className="project-quick-count" aria-label={language === 'ko' ? `${projects.length}개 중 ${index + 1}번째 프로젝트` : `Project ${index + 1} of ${projects.length}`}>{index + 1} / {projects.length}</span>
        <div>{index < projects.length - 1 && <a href={route(projects[index + 1])} aria-label={`${t.next}: ${localized(projects[index + 1].name, projects[index + 1].nameEn, language)}`}><span>{language === 'ko' ? '다음' : 'Next'}</span><strong>{localized(projects[index + 1].name, projects[index + 1].nameEn, language)}</strong><span aria-hidden="true">→</span></a>}</div>
      </nav>

      {/* C. Service overview: introduction, intended users, actual usage metrics. */}
      {(project.overview || project.overviewEn || audience || !!project.usageMetrics?.length) && <section className="project-detail-section" id="overview"><h2 data-lang-text>{t.overview}</h2>
        {(project.overview || project.overviewEn) && <p data-lang-text>{localized(project.overview || '', project.overviewEn, language)}</p>}
        {audience && <p className="project-audience"><span data-lang-text>{t.audience}</span> <span data-lang-text>{audience}</span></p>}
        {!!project.usageMetrics?.length && <div className="project-metrics" aria-label={t.scale}>{project.usageMetrics.map((item) => <div key={item.id}><span data-lang-text>{localized(item.label, item.labelEn, language)}</span><strong data-lang-text>{localized(item.value, item.valueEn, language)}</strong></div>)}</div>}
      </section>}

      {/* Development and operation: one current operations paragraph and a compact fact list. */}
      {(project.operationNote || factRows.length > 0 || !!project.facts?.length) && <section className="project-detail-section"><h2 data-lang-text>{t.operation}</h2>
        {project.operationNote && <p data-lang-text>{localized(project.operationNote, project.operationNoteEn, language)}</p>}
        <dl className="project-facts">{factRows.map(([key,value]) => <div key={key}><dt data-lang-text>{key}</dt><dd data-lang-text>{value}</dd></div>)}{project.facts?.map((item) => <div key={item.id}><dt data-lang-text>{localized(item.label,item.labelEn,language)}</dt><dd data-lang-text>{localized(item.value,item.valueEn,language)}</dd></div>)}</dl>
      </section>}

      {!!project.features?.length && <section className="project-detail-section"><h2 data-lang-text>{t.features}</h2>{project.versionNote && <p className="project-version-note" data-lang-text>{localized(project.versionNote,project.versionNoteEn,language)}</p>}<ul className="detail-feature-list">{project.features.map((item) => <li key={item.id}>{item.icon && featureIcons.has(item.icon as IconName) && <Icon name={item.icon as IconName} />}<strong data-lang-text>{localized(item.title, item.titleEn, language)}</strong>{item.status && <small data-lang-text>{localized(item.status, item.statusEn, language)}</small>}<p data-lang-text>{localized(item.description, item.descriptionEn, language)}</p>{item.image && <img src={item.image} alt={language === 'en' ? item.imageAltEn || item.titleEn : item.imageAlt || item.title} loading="lazy" />}</li>)}</ul></section>}

      {/* F. Technology stack. */}
      {!!(project.technologyGroups?.length || project.technologies.length) && <section className="project-detail-section"><h2 data-lang-text>{slug === 'gsmsv' ? language === 'ko' ? 'V2 개발 기술' : 'V2 development stack' : t.technology}</h2>{project.technologyGroups?.length ? <div className="technology-groups">{project.technologyGroups.map((group) => <div key={group.id}><h3 data-lang-text>{localized(group.name,group.nameEn,language)}</h3><ProjectTechnologyList names={group.items} />{group.note && <small data-lang-text>{localized(group.note,group.noteEn,language)}</small>}</div>)}</div> : <ProjectTechnologyList names={project.technologies} />}</section>}

      {relatedLinks.length > 0 && <section className="project-detail-section"><h2 data-lang-text>{slug === 'gsmsv' ? language === 'ko' ? 'V2 개발 저장소' : 'V2 development repositories' : language === 'ko' ? '현재 관련 저장소' : 'Current repositories'}</h2><div className="project-related-links">{relatedLinks.map((item) => outbound(item.url, localized(item.label,item.labelEn,language),item.id,'github'))}</div></section>}
      <nav className="project-pagination" aria-label={t.back}>
        <div className="pagination-slot pagination-previous">{index > 0 && <a href={route(projects[index - 1])}><span data-lang-text>← {t.previous}</span><strong>{localized(projects[index - 1].name, projects[index - 1].nameEn, language)}</strong></a>}</div>
        <div className="pagination-slot pagination-all"><a href={returnUrl} data-lang-text>{returnLabel}</a></div>
        <div className="pagination-slot pagination-next">{index >= 0 && index < projects.length - 1 && <a href={route(projects[index + 1])}><span data-lang-text>{t.next} →</span><strong>{localized(projects[index + 1].name, projects[index + 1].nameEn, language)}</strong></a>}</div>
      </nav>
    </main>
  </div>
}
