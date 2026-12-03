import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import sharp from 'sharp'
import { contentSchema, publicContent } from '../../shared/content.ts'

const original = JSON.parse(readFileSync('content/site.json', 'utf8'))
const content = contentSchema.parse(original)

test('approved main project roles, statuses, and side-project selection remain intact', () => {
  const main = content.projects.filter((item) => item.category === 'main' && item.published)
  assert.deepEqual(main.map((item) => [item.name, item.role, item.status]), [
    ['GOMS', '팀 리더 · 백엔드 파트 리더', '운영 중'],
    ['Washer', '팀 리더 · 백엔드 파트 리더', '운영 중'],
    ['GSMC', '팀 리더', '운영 중'],
    ['GSMSV', '백엔드 개발자', 'V2 개발 중'],
    ['Poppy', '팀 리더 · 백엔드 파트 리더', '운영 중'],
  ])
  assert.deepEqual(content.projects.filter((item) => item.category === 'side' && item.published).map((item) => item.name), [
    'Inryeok Bot', 'Trace', 'GAMI', '다마판', 'FocusGuard', 'Metamong Bot', 'HCBC', 'GOMS Discord Bot', 'euijun-web',
  ])
  const damapan = content.projects.find((item) => item.id === 'damapan')!
  assert.equal(damapan.nameEn, 'Damapan')
  const gami = content.projects.find((item) => item.id === 'gami')!
  assert.equal(gami.nameEn, undefined)
})

test('Content V2 remains compatible with older version-3 fields', () => {
  const old = structuredClone(original)
  delete old.about; delete old.events; delete old.uses; delete old.homepageUses
  for (const project of old.projects) {
    for (const key of ['slug','detailEnabled','logo','logoAlt','mockup','mockupAlt','overview','overviewEn','background','backgroundEn','platforms','teamSize','features','links','media'] as const) delete project[key]
  }
  assert.equal(contentSchema.safeParse(old).success, true)
})

test('detail slugs, structured links, and media paths are validated', () => {
  const duplicate = structuredClone(original)
  duplicate.projects[1].slug = duplicate.projects[0].slug
  assert.equal(contentSchema.safeParse(duplicate).success, false)
  const unsafe = structuredClone(original)
  unsafe.projects[0].links = [{ id: 'bad', published: true, type: 'website', label: 'Bad', labelEn: '', url: 'javascript:alert(1)' }]
  assert.equal(contentSchema.safeParse(unsafe).success, false)
  const invalidMedia = structuredClone(original)
  invalidMedia.projects[0].mockup = 'https://example.com/image.png'
  assert.equal(contentSchema.safeParse(invalidMedia).success, false)
  const duplicateUrl = structuredClone(original)
  duplicateUrl.projects[0].links = [{ id: 'duplicate-url', published: true, type: 'github-other', label: 'Repository', labelEn: 'Repository', url: duplicateUrl.projects[0].github }]
  assert.equal(contentSchema.safeParse(duplicateUrl).success, false)
  const sideDetail = structuredClone(original)
  const side = sideDetail.projects.find((item: { category?: string }) => item.category === 'side')
  side.slug = 'inryeok-bot'
  side.detailEnabled = true
  assert.equal(contentSchema.safeParse(sideDetail).success, false)
})

test('unpublished project details and nested data are removed from public content', () => {
  const draft = structuredClone(content)
  draft.projects[0].published = false
  draft.projects[1].links = [{ id: 'hidden', published: false, type: 'website', label: 'Hidden', labelEn: '', url: 'https://example.com' }]
  const result = publicContent(draft)
  assert.equal(result.projects.some((item) => item.id === 'goms'), false)
  assert.equal(result.projects[0].links?.length, 0)
  assert.equal(result.events?.length, 6)
  assert.equal(result.uses?.length, 13)
})

test('project logos and mockups are valid images and the real Poppy mockup is not distorted', async () => {
  for (const slug of ['goms','washer','gsmc','gsmsv','poppy']) {
    for (const kind of ['logo','mockup'] as const) {
      const path = `public/images/projects/${slug}-${kind}.png`
      const meta = await sharp(readFileSync(path)).metadata()
      assert.equal(meta.format, 'png', path)
      assert.ok(meta.width && meta.height, path)
      if (kind === 'logo') assert.equal(meta.width, meta.height, path)
      else if (slug === 'poppy') {
        assert.ok(meta.width / meta.height > 1.5, path)
        assert.equal(content.projects.find((project) => project.id === slug)?.mockupKind, 'real')
      } else if (slug !== 'gsmsv') assert.ok(Math.abs(meta.width / meta.height - 16 / 9) < 0.002, path)
    }
  }
})

test('real mockups are referenced at their original paths with honest bilingual metadata', async () => {
  for (const slug of ['goms','washer','gsmc']) {
    const project = content.projects.find((item) => item.id === slug)!
    assert.equal(project.mockup, `/images/projects/${slug}-mockup.png`)
    assert.equal(project.mockupKind, 'real')
    assert.ok(project.mockupCaption && project.mockupCaptionEn)
    assert.ok(project.mockupAlt && project.mockupAltEn)
    const metadata = await sharp(readFileSync(`public${project.mockup}`)).metadata()
    assert.equal(metadata.format,'png')
    assert.ok(metadata.width && metadata.height && Math.abs(metadata.width/metadata.height-16/9)<.01)
  }
  assert.equal(content.projects.find((item) => item.id === 'gsmsv')?.mockupKind, 'placeholder')
  assert.equal(content.projects.find((item) => item.id === 'poppy')?.mockupKind, 'real')
})

test('original project logo and mockup bytes are unchanged (owner excluded optimizing these assets)', () => {
  const expected: Record<string, string> = {
    'public/images/projects/goms-logo.png': '515119082b6a52a9e8b26c58efe9b78d65f7ee0e3667e6b79ef3e9d5a02b914a',
    'public/images/projects/goms-mockup.png': '646f244ce636707b6872c19ef85253a48727be659decf9b9259662ce297fb75d',
    'public/images/projects/gsmc-logo.png': '08bd5fe3c677b3af1a087ed13855cc337932136e45f015d22599f1ac85d14bdb',
    'public/images/projects/gsmc-mockup.png': '9c8abb5c22e8555fa1e50730954a0fd4dd10333b32c49096bea63207e1243faa',
    'public/images/projects/gsmsv-logo.png': '78b53284edcb6d57f4f192b2ad1e9bf9ada3718bfa1f87dfc1874ddd0c1424b0',
    'public/images/projects/gsmsv-mockup.png': '3de4a79bea36b30c417718648534d7f9cda456e3e78cba38bfdbb6f57f730c42',
    'public/images/projects/poppy-logo.png': '7d72ed2ed97323c457adfa878ceafc67fa3b054623340f557a0329f98d137c59',
    'public/images/projects/poppy-mockup.png': 'ee34d272a5594dc74f6fcd6d504e463e470307b362650061839a134e41974e9e',
    'public/images/projects/washer-logo.png': '8b02109e498dded29726adaf6eb4dcc7fe6107e8cfd1488d0a41e3e1fc76f584',
    'public/images/projects/washer-mockup.png': '7c615649c8e21988f1a77cd633462ef59e0106a874f1c5c9c2d585a9cd2355f5',
  }
  for (const [path, hash] of Object.entries(expected)) {
    const actual = createHash('sha256').update(readFileSync(path)).digest('hex')
    assert.equal(actual, hash, `${path} bytes changed — original logos and mockups must not be recompressed or resized`)
  }
})

test('homepage shows exactly the approved 6 categories and 25 representative technologies', () => {
  const homepageUses = content.homepageUses ?? []
  assert.equal(homepageUses.length, 6)
  const allIds = new Set((content.uses ?? []).flatMap((group) => group.items).map((item) => typeof item === 'string' ? null : item.id).filter((value): value is string => value !== null))
  let total = 0
  const seen = new Set<string>()
  for (const category of homepageUses) {
    for (const id of category.itemIds) {
      assert.ok(allIds.has(id), `homepageUses references unknown technology id: ${id}`)
      assert.ok(!seen.has(id), `homepageUses lists ${id} more than once`)
      seen.add(id)
      total += 1
    }
  }
  assert.equal(total, 25)
  assert.deepEqual(homepageUses.map((item) => item.name), ['백엔드 개발', '데이터베이스', '인프라 및 서비스 운영', 'API 설계 및 품질 관리', '개발 및 자동화', '프로젝트 관리 및 협업'])
})

test('About communicates the four approved experience areas and Now is worded distinctly', () => {
  assert.ok(content.about)
  assert.equal(content.about!.introduction, '백엔드 개발을 중심으로 서비스의 개발과 운영을 경험하고 있습니다. 기술적인 문제 해결뿐만 아니라 제품 기획과 팀 운영에도 관심을 가지고 있습니다.')
  assert.deepEqual(content.about!.identity.map((item) => item.title), ['서비스 개발 및 운영', '프로젝트 리더십', '오픈소스 활동', '학생 자치 및 조직 운영'])
  assert.deepEqual(content.about!.identity.map((item) => item.titleEn), ['Service Development & Operations', 'Project Leadership', 'Open Source', 'Student Leadership & Organization'])
  assert.equal(content.about!.leadership.length, 0)
  const now = content.now ?? []
  assert.deepEqual(now.map((item) => item.title), ['서비스 개발 및 운영', '학생 자치회 운영', '오픈소스 활동', '취업 및 진로 준비'])
  assert.match(now[0]!.description, /GOMS.*Washer.*GSMC/)
  assert.match(now[1]!.description, /제9대 전교 학생회장/)
  assert.match(now[2]!.description, /Spring Config Contract/)
  for (const aboutItem of content.about!.identity) {
    const nowItem = now.find((item) => item.title === aboutItem.title)
    if (nowItem) assert.notEqual(nowItem.description, aboutItem.description, `Now and About restate "${aboutItem.title}" with identical wording`)
  }
})
test('profile carries the approved tagline, contact message, and an editable student-council leadership line', () => {
  assert.equal(content.profile.tagline, '서비스를 만들고, 팀과 함께 성장합니다.')
  assert.equal(content.profile.taglineEn, 'I build services and grow alongside my team.')
  assert.equal(content.profile.contactText, '언제든 편하게 연락 주세요.')
  assert.equal(content.profile.contactTextEn, 'Feel free to reach out anytime.')
  assert.equal(content.profile.leadershipRole, '제9대 전교 학생회장')
  assert.equal(content.profile.leadershipRoleEn, '9th Student Body President')
})

test('event roles, venues, and project associations match the approved list; no invented links for assistants', () => {
  const byId = Object.fromEntries((content.events ?? []).map((item) => [item.id, item]))
  assert.equal(byId.hackathon.venue, '여수 히든베이호텔')
  assert.equal(byId.hackathon.project, 'trace')
  assert.equal(byId.hackathon.url, 'https://github.com/9-jodae/Trace-Server')
  assert.equal(byId['future-education'].project, 'poppy')
  assert.equal(byId.softwave.venue, '서울 코엑스 A홀')
  assert.equal(byId.softwave.project, 'goms')
  assert.equal(byId['ai-tech-plus-2025'].project, 'gsmc')
  assert.equal(byId['ai-tech-plus-2025'].venue, '광주 김대중컨벤션센터')
  assert.equal(byId.vocational.project, undefined)
  assert.equal(byId.vocational.url, undefined)
  assert.deepEqual([byId.vocational.role, byId.vocational.roleEn], ['운영 도우미', 'Event assistant'])
  assert.deepEqual([byId.vocational.description, byId.vocational.descriptionEn], [byId.vocational.role, byId.vocational.roleEn])
  assert.equal(byId.aisw.project, undefined)
  assert.equal(byId.aisw.url, undefined)
  assert.deepEqual([byId.aisw.role, byId.aisw.roleEn], ['운영 도우미', 'Event assistant'])
  assert.deepEqual([byId.aisw.description, byId.aisw.descriptionEn], [byId.aisw.role, byId.aisw.roleEn])
  assert.notEqual(byId.hackathon.description, byId.hackathon.role, 'the joint hackathon keeps its richer description, not a role duplicate')
  // The renderer only hides a description that matches its role in the SAME language, so a fix
  // applied to the Korean side alone can leave the English side redundantly duplicated (and vice
  // versa) without any test noticing. Assert both languages are deduplicated together everywhere.
  for (const event of content.events ?? []) {
    const koDuplicate = event.description === event.role
    const enDuplicate = event.descriptionEn === event.roleEn
    assert.equal(koDuplicate, enDuplicate, `"${event.id}" is deduplicated in only one language (ko dup=${koDuplicate}, en dup=${enDuplicate})`)
  }
  assert.deepEqual([byId['future-education'].description, byId['future-education'].descriptionEn], [byId['future-education'].role, byId['future-education'].roleEn])
  assert.deepEqual([byId.softwave.description, byId.softwave.descriptionEn], [byId.softwave.role, byId.softwave.roleEn])
  assert.deepEqual([byId['ai-tech-plus-2025'].description, byId['ai-tech-plus-2025'].descriptionEn], [byId['ai-tech-plus-2025'].role, byId['ai-tech-plus-2025'].roleEn])
})

test('Spring Config Contract links GitHub, a published Maven Central artifact, and the Gradle Plugin Portal in that order', () => {
  const owned = content.openSource.owned!.find((item) => item.id === 'spring-config-contract')!
  assert.equal(owned.url, 'https://github.com/inryeok-office/spring-config-contract')
  assert.deepEqual(owned.links?.map((link) => link.id), ['maven-central', 'gradle-plugin-portal'])
  const maven = owned.links!.find((link) => link.id === 'maven-central')!
  assert.equal(maven.url, 'https://central.sonatype.com/artifact/io.github.inryeok-office/config-contract-core')
  assert.equal(maven.label, 'Maven Central')
  assert.equal(maven.published, true)
})
test('FocusGuard, Damapan, and Washer carry the approved service and repository links', () => {
  const focusguard = content.projects.find((item) => item.id === 'focusguard')!
  assert.equal(focusguard.github, 'https://github.com/exijn/focus-guard')
  assert.ok(focusguard.links?.some((link) => link.url === 'https://chromewebstore.google.com/detail/focusguard/bfkbebelhflgijlimkoijlccnbaeocki'))
  const damapan = content.projects.find((item) => item.id === 'damapan')!
  assert.equal(damapan.github, 'https://github.com/exijn/damapan')
  assert.ok(damapan.links?.some((link) => link.url === 'https://damapan.exijn.com/'))
  const washer = content.projects.find((item) => item.id === 'washer')!
  assert.ok(washer.links?.some((link) => link.url === 'https://www.washer-gsm.com/'))
})
