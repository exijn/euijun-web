import type { SiteContent, Project } from './content.ts'

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function renderMetadata(html: string, profile: SiteContent['profile'], language: 'ko' | 'en' = 'ko', project?: Project) {
  const name = language === 'en' ? profile.englishName : profile.name
  const role = language === 'en' ? profile.roleEn || profile.role : profile.role
  const title = project ? `${project.name} · ${name}` : `${name} · ${role}`
  const description = project ? (language === 'en' ? project.headlineEn || project.headline : project.headline) : language === 'en' ? `${profile.taglineEn || profile.tagline} ${profile.introductionEn || profile.introduction}` : `${profile.tagline} ${profile.introduction}`
  const basePath = project ? `/projects/${project.slug}` : ''
  const canonical = profile.website.replace(/\/$/, '') + (language === 'en' ? '/en' + basePath : basePath || '/')
  const values: Record<string, string> = { description, 'og:title': title, 'og:description': description, 'og:site_name': profile.englishName, 'og:image:alt': project ? `${project.name} project image` : `${profile.englishName} — ${role}` }
  let result = html.replace(/<html lang="[^"]*"/, () => `<html lang="${language}"`).replace(/<title>.*?<\/title>/, () => `<title>${escape(title)}</title>`)
  for (const [key, value] of Object.entries(values)) {
    result = result.replace(new RegExp(`((?:name|property)="${key}" content=")[^"]*`), (_, prefix: string) => prefix + escape(value))
  }
    result = result.replace(/<link rel="canonical" href="[^"]*" \/>/, () => `<link rel="canonical" href="${escape(canonical)}" />\n    <link rel="alternate" hreflang="ko" href="${escape(profile.website.replace(/\/$/, '') + (basePath || '/'))}" />\n    <link rel="alternate" hreflang="en" href="${escape(profile.website.replace(/\/$/, '') + '/en' + basePath)}" />\n    <link rel="alternate" hreflang="x-default" href="${escape(profile.website.replace(/\/$/, '') + (basePath || '/'))}" />`)
  result = result.replace(/<meta property="og:locale" content="[^"]*"/, () => `<meta property="og:locale" content="${language === 'en' ? 'en_US' : 'ko_KR'}"`)
    .replace(/<meta property="og:url" content="[^"]*"/, () => `<meta property="og:url" content="${escape(canonical)}"`)
    .replace(/<meta property="og:image" content="[^"]*"/, () => `<meta property="og:image" content="${escape(profile.website.replace(/\/$/, '') + (project?.mockup || (language === 'en' ? '/images/og-en.png' : '/images/og.png')))}"`)
  const sameAs = [profile.github, profile.linkedin].filter(Boolean)
  const person = { '@context': 'https://schema.org', '@type': 'Person', name: profile.name, alternateName: profile.englishName, url: profile.website, jobTitle: role, sameAs }
  const structured = project ? { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, url: canonical, primaryImageOfPage: project.mockup ? profile.website.replace(/\/$/, '') + project.mockup : undefined, about: { '@type': 'SoftwareApplication', name: project.name, description } } : person
  const links = [profile.github ? `<a href="${escape(profile.github)}">GitHub</a>` : '', profile.email ? `<a href="mailto:${escape(profile.email)}">${language === 'en' ? 'Email' : '이메일'}</a>` : ''].filter(Boolean).join(' · ')
  return result.replaceAll('https://exijn.com', () => profile.website.replace(/\/$/, ''))
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script type="application/ld+json">${JSON.stringify(structured).replaceAll('<', '\\u003c')}</script>`)
    .replace(/<noscript>[\s\S]*?<\/noscript>/, () => `<noscript>${escape(title)}. ${escape(description)} ${links} ${language === 'en' ? 'Enable JavaScript to see the full profile.' : '전체 소개를 보려면 JavaScript를 활성화해 주세요.'}</noscript>`)
}
