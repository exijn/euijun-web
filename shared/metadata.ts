import type { SiteContent, Project } from './content.ts'

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** OG image assets are always generated at 1200x630 (see scripts/generate-og.mjs); kept as a constant rather than probed at runtime. */
const OG_IMAGE_WIDTH = '1200'
const OG_IMAGE_HEIGHT = '630'

export interface ResolvedMetadata {
  title: string
  description: string
  canonical: string
  locale: string
  role: string
  ogImage: string
  ogImageAlt: string
  ogImageWidth: string
  ogImageHeight: string
}

/** Pure metadata resolution shared by build-time HTML rendering and client-side runtime sync, so the two paths cannot diverge. */
export function resolveMetadata(profile: SiteContent['profile'], language: 'ko' | 'en' = 'ko', project?: Project, page?: 'uses'): ResolvedMetadata {
  const name = language === 'en' ? profile.englishName : profile.name
  const role = language === 'en' ? profile.roleEn || profile.role : profile.role
  const usesTitle = language === 'en' ? 'Technologies & Tools' : '기술 및 개발 환경'
  const usesDescription = language === 'en' ? 'All technologies and tools I use, grouped by category.' : '분류별로 정리한 전체 기술과 개발 도구입니다.'
  const title = project ? `${name} · ${project.name}` : page === 'uses' ? `${name} · ${usesTitle}` : name
  const description = project ? (language === 'en' ? project.headlineEn || project.headline : project.headline) : page === 'uses' ? usesDescription : language === 'en' ? `${profile.taglineEn || profile.tagline} ${profile.introductionEn || profile.introduction}` : `${profile.tagline} ${profile.introduction}`
  const basePath = project ? `/projects/${project.slug}` : page === 'uses' ? '/uses' : ''
  const canonical = profile.website.replace(/\/$/, '') + (language === 'en' ? '/en' + basePath : basePath || '/')
  const defaultOgImage = language === 'en' ? '/images/og-en.png' : '/images/og.png'
  const usesOgImage = language === 'en' ? '/images/og-uses-en.png' : '/images/og-uses.png'
  const projectOgImage = project ? `/images/og-${project.slug}${language === 'en' ? '-en' : ''}.png` : undefined
  const ogImageAlt = project ? `${project.name} project image` : page === 'uses' ? usesTitle : `${profile.englishName} — ${role}`
  const ogImage = profile.website.replace(/\/$/, '') + (projectOgImage || (page === 'uses' ? usesOgImage : defaultOgImage))
  return { title, description, canonical, locale: language === 'en' ? 'en_US' : 'ko_KR', role, ogImage, ogImageAlt, ogImageWidth: OG_IMAGE_WIDTH, ogImageHeight: OG_IMAGE_HEIGHT }
}

export function renderMetadata(html: string, profile: SiteContent['profile'], language: 'ko' | 'en' = 'ko', project?: Project, page?: 'uses') {
  const resolved = resolveMetadata(profile, language, project, page)
  const { title, description, canonical, locale, role, ogImage, ogImageAlt, ogImageWidth, ogImageHeight } = resolved
  const basePath = project ? `/projects/${project.slug}` : page === 'uses' ? '/uses' : ''
  const values: Record<string, string> = { description, 'og:title': title, 'og:description': description, 'og:site_name': profile.englishName, 'og:image:alt': ogImageAlt, 'twitter:image:alt': ogImageAlt }
  let result = html.replace(/<html lang="[^"]*"/, () => `<html lang="${language}"`).replace(/<title>.*?<\/title>/, () => `<title>${escape(title)}</title>`)
  for (const [key, value] of Object.entries(values)) {
    result = result.replace(new RegExp(`((?:name|property)="${key}" content=")[^"]*`), (_, prefix: string) => prefix + escape(value))
  }
    result = result.replace(/<link rel="canonical" href="[^"]*" \/>/, () => `<link rel="canonical" href="${escape(canonical)}" />\n    <link rel="alternate" hreflang="ko" href="${escape(profile.website.replace(/\/$/, '') + (basePath || '/'))}" />\n    <link rel="alternate" hreflang="en" href="${escape(profile.website.replace(/\/$/, '') + '/en' + basePath)}" />\n    <link rel="alternate" hreflang="x-default" href="${escape(profile.website.replace(/\/$/, '') + (basePath || '/'))}" />`)
  result = result.replace(/<meta property="og:locale" content="[^"]*"/, () => `<meta property="og:locale" content="${locale}"`)
    .replace(/<meta property="og:url" content="[^"]*"/, () => `<meta property="og:url" content="${escape(canonical)}"`)
    .replace(/<meta property="og:image" content="[^"]*"/, () => `<meta property="og:image" content="${escape(ogImage)}"`)
    .replace(/<meta property="og:image:width" content="[^"]*"/, () => `<meta property="og:image:width" content="${ogImageWidth}"`)
    .replace(/<meta property="og:image:height" content="[^"]*"/, () => `<meta property="og:image:height" content="${ogImageHeight}"`)
    .replace(/<meta name="twitter:image" content="[^"]*"/, () => `<meta name="twitter:image" content="${escape(ogImage)}"`)
  const sameAs = [profile.github, profile.linkedin].filter(Boolean)
  const person = { '@context': 'https://schema.org', '@type': 'Person', name: profile.name, alternateName: profile.englishName, url: profile.website, jobTitle: role, sameAs }
  const structured = project ? { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, url: canonical, primaryImageOfPage: project.mockup ? profile.website.replace(/\/$/, '') + project.mockup : undefined, about: { '@type': 'SoftwareApplication', name: project.name, description } } : page === 'uses' ? { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: canonical } : person
  const links = [profile.github ? `<a href="${escape(profile.github)}">GitHub</a>` : '', profile.email ? `<a href="mailto:${escape(profile.email)}">${language === 'en' ? 'Email' : '이메일'}</a>` : ''].filter(Boolean).join(' · ')
  return result.replaceAll('https://exijn.com', () => profile.website.replace(/\/$/, ''))
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script type="application/ld+json">${JSON.stringify(structured).replaceAll('<', '\\u003c')}</script>`)
    .replace(/<noscript>[\s\S]*?<\/noscript>/, () => `<noscript>${escape(title)}. ${escape(description)} ${links} ${language === 'en' ? 'Enable JavaScript to see the full profile.' : '전체 소개를 보려면 JavaScript를 활성화해 주세요.'}</noscript>`)
}
