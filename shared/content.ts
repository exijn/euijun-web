import { z } from 'zod'
import technologyIcons from '../content/technology-icons.json' with { type: 'json' }

const text = (max = 500) => z.string().trim().max(max).refine((value) => ![...value].some((char) => char.charCodeAt(0) < 32 && !['\n', '\r', '\t'].includes(char)), '제어 문자는 사용할 수 없습니다.')
const required = (max = 100) => text(max).min(1, '필수 항목입니다.')
const link = text(500).refine((value) => {
  if (!value) return true
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password } catch { return false }
}, 'https:// 주소를 입력하세요.')
const requiredUrl = (max = 500) => text(max).min(1, '필수 항목입니다.').refine((value) => {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password } catch { return false }
}, 'https:// 주소를 입력하세요.')
const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/, 'ID는 영문 소문자·숫자·하이픈 40자 이내입니다.')
const imagePath = (prefix: string) => z.string().max(200).refine((value) => !value || new RegExp(`^/images/${prefix}/[a-z0-9/_-]+\\.(webp|avif|png|jpe?g)$`).test(value), '이미지 경로를 확인하세요.')
const image = imagePath('projects')
const eventImage = z.string().max(200).refine((value) => !value || /^\/images\/(?:events|projects)\/[a-z0-9/_-]+\.(?:webp|avif|png|jpe?g)$/.test(value), '행사 이미지 경로를 확인하세요.')
const base = { id, published: z.boolean() }
const localizedItem = { title: required(150), titleEn: required(150), description: text(600), descriptionEn: text(600) }
const projectLinkSchema = z.object({ ...base, type: z.enum(['website', 'app-store', 'google-play', 'organization', 'github-server', 'github-web', 'github-app', 'github-agent', 'github-bot', 'github-infra', 'github-devops', 'github-contracts', 'github-other', 'documentation', 'historical', 'demo', 'other']), label: required(100), labelEn: text(100), url: requiredUrl() }).strict()
const mediaSchema = z.object({ ...base, image, alt: required(200), altEn: text(200), caption: text(300), captionEn: text(300) }).strict()
const projectFactSchema = z.object({ ...base, label: required(100), labelEn: required(100), value: required(160), valueEn: required(160) }).strict()
const technologyGroupSchema = z.object({ ...base, name: required(100), nameEn: required(100), items: z.array(required(70)).min(1).max(25), note: text(250).optional(), noteEn: text(250).optional() }).strict()
const projectHighlightSchema = z.object({ ...base, text: required(250), textEn: required(250) }).strict()
const color = z.string().regex(/^#[0-9a-f]{6}$/i, '색상은 #rrggbb 형식의 16진수입니다.')
// Vercel Blob public URL host is <storeId>.public.blob.vercel-storage.com; the exact storeId for this
// deployment is verified separately in server/content-service.ts against the configured blob token.
const portfolioUrl = z.string().max(500).refine((value) => !value || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/portfolio\/[a-zA-Z0-9/_.-]+\.pdf$/.test(value), 'Vercel Blob의 portfolio/ 경로 PDF 주소만 허용합니다.')

export const projectSchema = z.object({
  ...base, name: required(60), nameEn: text(60).optional(), headline: required(150), team: text(60), role: required(150), status: text(60), color,
  category: z.enum(['main', 'side']).optional(), headlineEn: text(150).optional(), roleEn: text(150).optional(),
  slug: id.optional(), detailEnabled: z.boolean().optional(), logo: image.optional(), logoAlt: text(200).optional(), logoAltEn: text(200).optional(), mockup: image.optional(), mockupAlt: text(200).optional(), mockupAltEn: text(200).optional(),
  mockupKind: z.enum(['real', 'placeholder']).optional(), mockupCaption: text(300).optional(), mockupCaptionEn: text(300).optional(),
  overview: text(2000).optional(), overviewEn: text(2000).optional(), background: text(2000).optional(), backgroundEn: text(2000).optional(),
  targetAudience: text(300).optional(), targetAudienceEn: text(300).optional(), organization: text(120).optional(), organizationEn: text(120).optional(),
  developmentStart: text(80).optional(), developmentStartEn: text(80).optional(), releasePeriod: text(80).optional(), releasePeriodEn: text(80).optional(),
  teamComposition: text(300).optional(), teamCompositionEn: text(300).optional(), operationNote: text(1000).optional(), operationNoteEn: text(1000).optional(),
  versionNote: text(500).optional(), versionNoteEn: text(500).optional(), future: text(1000).optional(), futureEn: text(1000).optional(),
  usageMetrics: z.array(projectFactSchema).max(6).optional(), facts: z.array(projectFactSchema).max(16).optional(),
  highlights: z.array(projectHighlightSchema).max(8).optional(), technologyGroups: z.array(technologyGroupSchema).max(16).optional(),
  platforms: z.array(z.enum(['web', 'android', 'ios', 'desktop', 'robot', 'other'])).max(6).optional(), teamSize: text(80).optional(), teamSizeEn: text(80).optional(),
  features: z.array(z.object({ ...base, ...localizedItem, icon: text(50).optional(), image: image.optional(), imageAlt: text(200).optional(), imageAltEn: text(200).optional(), status: text(80).optional(), statusEn: text(80).optional() }).strict().refine((value) => !value.image || Boolean(value.imageAlt), { message: '기능 이미지 설명이 필요합니다.', path: ['imageAlt'] })).max(12).optional(),
  links: z.array(projectLinkSchema).max(20).optional(), media: z.array(mediaSchema).max(12).optional(), demoVideoUrl: link.optional(),
  statusEn: text(60).optional(), period: text(80).optional(), serviceUrl: link.optional(),
  technologies: z.array(required(50)).max(8), work: z.array(required(200)).max(8), note: text(400),
  image, imageAlt: text(200), github: link,
  screenshots: z.array(z.object({ ...base, image, alt: required(200), caption: text(300) }).strict()).max(4),
  documents: z.array(z.object({ ...base, label: required(100), url: requiredUrl() }).strict()).max(8),
}).strict().refine((value) => !value.image || Boolean(value.imageAlt), { message: '이미지 설명(alt)을 입력하세요.', path: ['imageAlt'] })

export const waySchema = z.object({ ...base, title: required(100), sub: text(150), text: required(500) }).strict()

const photoSchema = z.object({ image: imagePath('profile'), alt: text(200), altEn: text(200).optional() }).strict()
  .refine((value) => !value.image || Boolean(value.alt), { message: '사진 설명(alt)을 입력하세요.', path: ['alt'] })
export const defaultPortfolioPath = '/portfolio/portfolio.pdf'
const portfolioSchema = z.object({
  label: text(100), url: portfolioUrl, updatedAt: z.union([z.literal(''), z.iso.date()]),
  title: text(100).optional(), titleEn: text(100).optional(), description: text(300).optional(), descriptionEn: text(300).optional(),
  status: z.enum(['preparing', 'published', 'hidden']).optional(), defaultPath: z.literal(defaultPortfolioPath).optional(),
  fileSize: text(20).optional(), pageCount: z.number().int().positive().optional(),
}).strict()
  .refine((value) => !value.url || Boolean(value.label), { message: '포트폴리오 PDF 라벨을 입력하세요.', path: ['label'] })

export type Portfolio = z.infer<typeof portfolioSchema>
export const portfolioStatus = (value: Portfolio) => value.status ?? (value.url ? 'published' : 'preparing')
export const portfolioDocumentUrl = (value: Portfolio) => portfolioStatus(value) === 'published' ? value.url || defaultPortfolioPath : ''

export const contentSchema = z.object({
  schemaVersion: z.literal(3),
  profile: z.object({
    name: required(50), englishName: required(80), role: required(80),
    tagline: required(200), introduction: required(600), school: required(150), schoolShort: required(60),
    roleEn: text(80).optional(), taglineEn: text(200).optional(), introductionEn: text(600).optional(),
    schoolEn: text(150).optional(), department: text(100).optional(), departmentEn: text(100).optional(),
    contactTextEn: text(300).optional(), interestSummary: text(300).optional(), interestSummaryEn: text(300).optional(),
    leadershipRole: text(80).optional(), leadershipRoleEn: text(80).optional(),
    links: z.array(z.object({ ...base, platform: z.enum(['github', 'linkedin', 'tistory', 'instagram', 'discord', 'email', 'other']),
      label: required(80), labelEn: required(80), description: text(160), descriptionEn: text(160),
      url: text(500), username: text(100).optional(), action: z.enum(['link', 'copy']).optional(), icon: z.enum(['github', 'linkedin', 'mail', 'link', 'write', 'instagram', 'discord']).optional(),
    }).strict().refine((item) => item.action === 'copy' ? Boolean(item.username) && !item.url : item.platform === 'email' ? /^mailto:[^\s@?]+@[^\s@?]+\.[^\s@?]+$/.test(item.url) : requiredUrl().safeParse(item.url).success,
      { message: '이메일은 mailto:주소, 다른 링크는 안전한 https:// 주소를 입력하세요.', path: ['url'] })).max(20).optional(),
    email: z.union([z.literal(''), z.email().max(150)]), github: link, linkedin: link,
    website: z.url().refine((value) => {
      try {
        const url = new URL(value)
        return url.protocol === 'https:' && url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password
      } catch { return false }
    }, 'https:// 도메인 주소만 입력하세요.'), domain: required(100),
    contactText: required(300), photo: photoSchema, portfolio: portfolioSchema,
  }).strict(),
  projects: z.array(projectSchema).max(30),
  ways: z.array(waySchema).max(6),
  openSource: z.object({
    checkedAt: z.iso.date(),
    verifiedCount: z.number().int().nonnegative().optional(), displayThreshold: z.enum(['5+', '10+', '20+', '30+', '50+']).optional(), representativeIds: z.array(id).max(10).optional(),
    owned: z.array(z.object({ ...base, name: required(100), description: required(300), descriptionEn: required(300), url: requiredUrl(), links: z.array(projectLinkSchema).max(10).optional() }).strict()).max(10).optional(),
    contributions: z.array(z.object({
      ...base, name: required(100), repo: text(150), description: required(300), descriptionEn: text(300).optional(),
      url: z.url().refine((value) => /^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/\d+$/.test(value), 'GitHub PR 주소를 입력하세요.'),
      number: z.number().int().positive(), status: z.enum(['merged', 'open', 'closed', 'reverted']),
    }).strict().refine((item) => item.url.endsWith('/pull/' + item.number), { message: 'PR 번호와 URL이 일치해야 합니다.', path: ['number'] })).max(50),
  }).strict(),
  activities: z.array(z.object({ ...base, period: text(80), title: required(150), titleEn: text(150).optional(), description: text(600), descriptionEn: text(600).optional() }).strict()).max(30),
  now: z.array(z.object({ ...base, title: required(150), titleEn: required(150), description: text(400), descriptionEn: text(400) }).strict()).max(8).optional(),
  nowUpdatedAt: z.union([z.literal(''), z.iso.date()]).optional(),
  about: z.object({ heading: required(200), headingEn: required(200), introduction: required(800), introductionEn: required(800), identity: z.array(z.object({ ...base, ...localizedItem, icon: text(50) }).strict()).max(6), leadership: z.array(z.object({ ...base, ...localizedItem }).strict()).max(6) }).strict().optional(),
  events: z.array(z.object({ ...base, ...localizedItem, year: z.number().int().min(2000).max(2100), role: required(150), roleEn: required(150), venue: text(150).optional(), venueEn: text(150).optional(), project: id.optional(), image: eventImage.optional(), imageAlt: text(200).optional(), imageAltEn: text(200).optional(), url: link.optional() }).strict()).max(30).optional(),
  uses: z.array(z.object({ ...base, name: required(100), nameEn: required(100), items: z.array(z.union([required(80), z.object({ ...base, name: required(80), icon: z.string().refine((value) => Object.hasOwn(technologyIcons, value), '등록된 아이콘을 선택하세요.'), featured: z.boolean() }).strict()])).min(1).max(30) }).strict()).max(20).optional(),
  homepageUses: z.array(z.object({ ...base, name: required(100), nameEn: required(100), itemIds: z.array(id).min(1).max(10) }).strict()).max(10).optional(),
  writing: z.array(z.object({ ...base, title: required(180), titleEn: required(180), description: text(300), descriptionEn: text(300), publishedAt: z.iso.date(), url: requiredUrl() }).strict()).max(20).optional(),
  interests: z.array(z.object({ ...base, title: required(100), titleEn: required(100), description: text(300), descriptionEn: text(300), icon: text(50).optional() }).strict()).max(12).optional(),
  skills: z.array(z.object({ ...base, name: required(60), items: z.array(required(60)).min(1).max(20) }).strict()).max(8),
}).strict().superRefine((content, ctx) => {
  const threshold = Number.parseInt(content.openSource.displayThreshold ?? '0', 10)
  if (threshold > (content.openSource.verifiedCount ?? 0)) ctx.addIssue({ code: 'custom', path: ['openSource','displayThreshold'], message: '표시 하한은 확인된 병합 PR 수를 넘을 수 없습니다.' })
  const representative = content.openSource.representativeIds ?? []
  if (new Set(representative).size !== representative.length || representative.some((id) => !content.openSource.contributions.some((item) => item.id === id && item.status === 'merged' && item.published))) ctx.addIssue({ code: 'custom', path: ['openSource','representativeIds'], message: '대표 기여는 중복 없는 공개 병합 PR ID여야 합니다.' })
  for (const [path, items] of [
    [['projects'], content.projects], [['ways'], content.ways], [['openSource', 'contributions'], content.openSource.contributions],
    [['activities'], content.activities], [['skills'], content.skills],
    [['profile', 'links'], content.profile.links ?? []], [['openSource', 'owned'], content.openSource.owned ?? []],
    [['now'], content.now ?? []], [['writing'], content.writing ?? []], [['interests'], content.interests ?? []], [['events'], content.events ?? []], [['uses'], content.uses ?? []],
    [['about', 'identity'], content.about?.identity ?? []], [['about', 'leadership'], content.about?.leadership ?? []],
    [['homepageUses'], content.homepageUses ?? []],
  ] as const) {
    const ids = new Set<string>()
    items.forEach((item, index) => {
      if (ids.has(item.id)) ctx.addIssue({ code: 'custom', path: [...path, index, 'id'], message: 'ID가 중복되었습니다.' })
      ids.add(item.id)
    })
  }
  content.openSource.owned?.forEach((item, index) => {
    const ids = new Set<string>()
    item.links?.forEach((link, linkIndex) => { if (ids.has(link.id)) ctx.addIssue({ code: 'custom', path: ['openSource','owned',index,'links',linkIndex,'id'], message: 'ID가 중복되었습니다.' }); ids.add(link.id) })
  })
  content.uses?.forEach((group, groupIndex) => {
    const featured = group.items.filter((item) => typeof item !== 'string' && item.featured)
    if (featured.length > 5) ctx.addIssue({ code: 'custom', path: ['uses', groupIndex, 'items'], message: '대표 기술은 분류당 최대 5개입니다.' })
    const ids = new Set<string>()
    group.items.forEach((item, index) => {
      if (typeof item === 'string') return
      if (ids.has(item.id)) ctx.addIssue({ code: 'custom', path: ['uses', groupIndex, 'items', index, 'id'], message: '기술 ID가 중복되었습니다.' })
      ids.add(item.id)
    })
  })
  content.events?.forEach((event, eventIndex) => {
    if (event.project && !content.projects.some((item) => item.id === event.project)) ctx.addIssue({ code: 'custom', path: ['events', eventIndex, 'project'], message: '연결된 프로젝트 ID를 찾을 수 없습니다.' })
  })
  const allTechnologyIds = new Set((content.uses ?? []).flatMap((group) => group.items).map((item) => typeof item === 'string' ? null : item.id).filter((value): value is string => value !== null))
  content.homepageUses?.forEach((group, groupIndex) => {
    group.itemIds.forEach((itemId, itemIndex) => {
      if (!allTechnologyIds.has(itemId)) ctx.addIssue({ code: 'custom', path: ['homepageUses', groupIndex, 'itemIds', itemIndex], message: '전체 기술 목록에 없는 ID입니다.' })
    })
  })
  content.projects.forEach((project, projectIndex) => {
    if (project.detailEnabled && !project.slug) ctx.addIssue({ code: 'custom', path: ['projects', projectIndex, 'slug'], message: '상세 페이지에는 slug가 필요합니다.' })
    if (project.published && project.detailEnabled && project.slug && !['goms', 'washer', 'gsmc', 'gsmsv', 'poppy'].includes(project.slug) && (!project.logo || !project.mockup)) ctx.addIssue({ code: 'custom', path: ['projects', projectIndex, 'mockup'], message: '기본 자리표시자가 없는 상세 페이지에는 로고와 목업이 필요합니다.' })
    if (project.slug && content.projects.some((other, index) => index !== projectIndex && other.slug === project.slug)) ctx.addIssue({ code: 'custom', path: ['projects', projectIndex, 'slug'], message: '프로젝트 경로가 중복되었습니다.' })
    const urls = [project.github, project.serviceUrl, project.demoVideoUrl, ...(project.links ?? []).map((item) => item.url)].filter(Boolean)
    if (new Set(urls).size !== urls.length) ctx.addIssue({ code: 'custom', path: ['projects', projectIndex, 'links'], message: '프로젝트 링크 URL이 중복되었습니다.' })
    for (const [key, items] of [['screenshots', project.screenshots], ['documents', project.documents], ['links', project.links ?? []], ['features', project.features ?? []], ['media', project.media ?? []], ['usageMetrics', project.usageMetrics ?? []], ['facts', project.facts ?? []], ['highlights', project.highlights ?? []], ['technologyGroups', project.technologyGroups ?? []]] as const) {
      const ids = new Set<string>()
      items.forEach((item, index) => {
        if (ids.has(item.id)) ctx.addIssue({ code: 'custom', path: ['projects', projectIndex, key, index, 'id'], message: 'ID가 중복되었습니다.' })
        ids.add(item.id)
      })
    }
  })
})

export type SiteContent = z.infer<typeof contentSchema>
export type Project = z.infer<typeof projectSchema>
export type Way = z.infer<typeof waySchema>
export type Screenshot = Project['screenshots'][number]
export type ProjectDocument = Project['documents'][number]

export function localizedPeriod(period: string, language: 'ko' | 'en') {
  return language === 'ko' ? period.replace(/\bPresent\b/g, '현재') : period.replace(/현재/g, 'Present')
}

// Formats a strict YYYY-MM-DD date for display: 2026.12.03 (ko) or December 3, 2026 (en).
export function localizedDate(isoDate: string, language: 'ko' | 'en') {
  if (!isoDate) return ''
  if (language === 'ko') return isoDate.replaceAll('-', '.')
  const date = new Date(`${isoDate}T00:00:00`)
  return Number.isNaN(date.getTime()) ? isoDate : date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

// 빌드 전에 비공개 항목을 제거합니다. 브라우저에서 단순히 숨기는 방식이 아닙니다.
export function publicContent(content: SiteContent): SiteContent {
  return {
    ...content,
    projects: content.projects.filter((item) => item.published).map((item) => ({
      ...item,
      screenshots: item.screenshots.filter((shot) => shot.published),
      documents: item.documents.filter((doc) => doc.published),
      links: item.links?.filter((link) => link.published),
      features: item.features?.filter((feature) => feature.published),
      media: item.media?.filter((media) => media.published),
      usageMetrics: item.usageMetrics?.filter((fact) => fact.published),
      facts: item.facts?.filter((fact) => fact.published),
      highlights: item.highlights?.filter((highlight) => highlight.published),
      technologyGroups: item.technologyGroups?.filter((group) => group.published),
    })),
    ways: content.ways.filter((item) => item.published),
    openSource: { ...content.openSource, owned: content.openSource.owned?.filter((item) => item.published).map((item) => ({ ...item, links: item.links?.filter((link) => link.published) })), contributions: content.openSource.contributions.filter((item) => item.published && item.status !== 'reverted') },
    activities: content.activities.filter((item) => item.published),
    skills: content.skills.filter((item) => item.published),
    profile: { ...content.profile, links: content.profile.links?.filter((item) => item.published), portfolio: { ...content.profile.portfolio, url: portfolioStatus(content.profile.portfolio) === 'published' ? content.profile.portfolio.url : '' } },
    now: content.now?.filter((item) => item.published),
    writing: content.writing?.filter((item) => item.published),
    interests: content.interests?.filter((item) => item.published),
    events: content.events?.filter((item) => item.published),
    uses: content.uses?.filter((item) => item.published).map((group) => ({ ...group, items: group.items.filter((item) => typeof item === 'string' || item.published) })),
    homepageUses: content.homepageUses?.filter((item) => item.published),
    about: content.about && { ...content.about, identity: content.about.identity.filter((item) => item.published), leadership: content.about.leadership.filter((item) => item.published) },
  }
}

export function validationMessages(value: unknown): string[] {
  const result = contentSchema.safeParse(value)
  return result.success ? [] : result.error.issues.map((issue) => `${issue.path.join('.')} — ${issue.message}`)
}
