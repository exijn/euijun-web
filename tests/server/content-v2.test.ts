import assert from 'node:assert/strict'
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
    'Inryeok Bot', 'Trace', 'GAMI (개미)', 'Damapan', 'FocusGuard', 'Metamong Bot', 'HCBC', 'GOMS Discord Bot', 'euijun-web',
  ])
})

test('Content V2 remains compatible with older version-3 fields', () => {
  const old = structuredClone(original)
  delete old.about; delete old.events; delete old.uses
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

test('publication-safe mockups are referenced with honest bilingual metadata', async () => {
  for (const slug of ['goms','washer','gsmc']) {
    const project = content.projects.find((item) => item.id === slug)!
    assert.equal(project.mockup, `/images/projects/${slug}-mockup-safe.png`)
    assert.equal(project.mockupKind, 'real')
    assert.match(project.mockupCaption ?? '', /개인정보를 제거해 재구성/)
    assert.match(project.mockupCaptionEn ?? '', /Privacy-safe illustrative/)
    assert.ok(project.mockupAlt && project.mockupAltEn)
    const metadata = await sharp(readFileSync(`public${project.mockup}`)).metadata()
    assert.equal(metadata.format,'png')
    assert.ok(metadata.width && metadata.height && Math.abs(metadata.width/metadata.height-16/9)<.01)
  }
  assert.equal(content.projects.find((item) => item.id === 'gsmsv')?.mockupKind, 'placeholder')
  assert.equal(content.projects.find((item) => item.id === 'poppy')?.mockupKind, 'real')
})
