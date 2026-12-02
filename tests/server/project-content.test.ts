import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { contentSchema, localizedPeriod, publicContent } from '../../shared/content.ts'

const content = contentSchema.parse(JSON.parse(readFileSync('content/site.json', 'utf8')))
const projects = content.projects.filter((project) => project.category === 'main' && project.published)

test('five service showcases keep approved names, facts, roles, and scoped metrics', () => {
  assert.deepEqual(projects.map(({ slug, name }) => [slug, name]), [
    ['goms', 'GOMS'], ['washer', 'Washer'], ['gsmc', 'GSMC'], ['gsmsv', 'GSMSV'], ['poppy', 'Poppy'],
  ])
  const byId = Object.fromEntries(projects.map((project) => [project.id, project]))
  assert.deepEqual(byId.goms.usageMetrics?.map(({ label, value }) => [label, value]), [['누적 가입자', '600명'], ['현재 이용자', '약 300명']])
  assert.deepEqual(byId.washer.usageMetrics?.map(({ label, value }) => [label, value]), [['현재 이용 대상 학생', '약 200명']])
  assert.deepEqual(byId.gsmc.usageMetrics?.map(({ label, value }) => [label, value]), [['현재 재학생 및 교사', '약 300명']])
  assert.deepEqual(byId.gsmsv.usageMetrics?.map(({ label, value }) => [label, value]), [['V1 현재 이용 학생', '약 200명']])
  assert.deepEqual(byId.poppy.usageMetrics?.map(({ label, value }) => [label, value]), [['누적 부스 체험자', '약 150명']])
  assert.equal(byId.gsmc.releasePeriod, 'V4 2026.12')
  assert.equal(byId.gsmc.status, '운영 중')
  assert.equal(byId.gsmsv.status, 'V2 개발 중')
  assert.match(byId.gsmsv.versionNote ?? '', /운영 중인 V1/)
  assert.equal(byId.poppy.releasePeriod, '2026.10')
  assert.match(byId.poppy.facts?.find((fact) => fact.id === 'robots')?.value ?? '', /2대/)
  assert.equal(byId.goms.links?.some((link) => link.type === 'website'), false)
  assert.equal(byId.washer.links?.find((link) => link.id === 'website')?.published, false, 'obsolete Washer deployment remains editable but is not linked publicly')
  assert.equal(byId.gsmsv.links?.find((link) => link.type === 'website')?.url, 'https://gsmsv.site')
})

test('every showcase keeps bilingual content and current-version features', () => {
  for (const project of projects) {
    for (const field of ['headline', 'headlineEn', 'overview', 'overviewEn', 'background', 'backgroundEn', 'targetAudience', 'targetAudienceEn', 'future', 'futureEn', 'logoAlt', 'logoAltEn', 'mockupAlt', 'mockupAltEn'] as const) {
      assert.ok(project[field]?.trim(), `${project.id}.${field}`)
    }
    assert.equal(project.features?.filter((feature) => feature.published).length, project.id === 'gsmsv' ? 4 : 6, project.id)
    for (const feature of project.features ?? []) {
      assert.ok(feature.title && feature.titleEn && feature.description && feature.descriptionEn, `${project.id}.${feature.id}`)
    }
    assert.ok((project.technologyGroups?.length ?? 0) >= 5, project.id)
    assert.ok((project.links?.length ?? 0) >= 4, project.id)
    assert.equal(new Set(project.links?.map((link) => link.url)).size, project.links?.length, project.id)
  }
})

test('public detail content prioritizes the current service and hides historical repositories', () => {
  const published = publicContent(content)
  const find = (slug: string) => published.projects.find((project) => project.slug === slug)!
  assert.equal(find('goms').releasePeriod, 'V3 2026')
  assert.equal(find('goms').links?.some((link) => link.id === 'bot'), true, 'the active GOMS Bot repository retains its V1 repository name')
  assert.equal(find('goms').facts?.some((fact) => fact.id === 'history'), false)
  assert.equal(find('washer').links?.some((link) => link.url.includes('washer-rho.vercel.app')), false)
  assert.equal(find('washer').links?.some((link) => link.url === 'https://www.washer-gsm.com/'), true)
  for (const project of published.projects.filter((item) => item.category === 'main')) assert.equal(project.links?.some((link) => link.type === 'historical'), false)
  assert.match(find('gsmsv').overview ?? '', /V1/)
  assert.match(find('gsmsv').operationNote ?? '', /V2/)
  assert.equal(find('gsmsv').features?.some((feature) => feature.status === 'V2 개발 범위'), false)
  assert.equal(content.projects.find((project) => project.slug === 'gsmsv')?.features?.some((feature) => feature.status === 'V2 개발 범위'), true, 'V2 development records remain editable')
})

test('current periods localize without changing fixed periods or public filtering', () => {
  assert.equal(localizedPeriod('2026.02 – Present', 'ko'), '2026.02 – 현재')
  assert.equal(localizedPeriod('2026.02 – 현재', 'en'), '2026.02 – Present')
  assert.equal(localizedPeriod('2026 – 2027', 'ko'), '2026 – 2027')
  const draft = structuredClone(content)
  draft.projects[0].technologyGroups![0].published = false
  draft.projects[0].usageMetrics![0].published = false
  const published = publicContent(draft)
  assert.equal(published.projects[0].technologyGroups?.some((group) => group.id === 'backend'), false)
  assert.equal(published.projects[0].usageMetrics?.some((metric) => metric.id === 'registrations'), false)
})

test('approved side-project classifications and GOMS Bot repository stay exact', () => {
  const side = Object.fromEntries(content.projects.filter((project) => project.category === 'side').map((project) => [project.id, project]))
  assert.deepEqual([side['inryeok-bot'].role, side['inryeok-bot'].roleEn], ['개인 프로젝트', 'Personal project'])
  assert.deepEqual([side.trace.role, side.trace.roleEn], ['해커톤 프로젝트', 'Hackathon project'])
  assert.deepEqual([side.gami.role, side.gami.roleEn], ['교내 아이디어페스티벌 팀 프로젝트', 'School Idea Festival team project'])
  assert.deepEqual([side.hcbc.role, side.hcbc.roleEn], ['팀 토이 프로젝트', 'Team toy project'])
  assert.deepEqual([side['goms-discord'].role, side['goms-discord'].roleEn, side['goms-discord'].github], ['팀 프로젝트', 'Team project', 'https://github.com/team-haribo/GOMS-Bot-V1'])
})

test('retired legacy mockups with private school data are not referenced or shipped', () => {
  for (const slug of ['goms', 'washer', 'gsmc']) {
    const project = projects.find((item) => item.slug === slug)
    assert.equal(project?.image, '')
    assert.equal(project?.imageAlt, '')
    assert.equal(existsSync(`public/images/projects/${slug}/${slug}-mockup.webp`), false)
    assert.equal(existsSync(`public/images/projects/${slug}-mockup.png`), true)
  }
})
