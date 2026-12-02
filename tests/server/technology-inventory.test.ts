import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { test } from 'node:test'
import { contentSchema, publicContent } from '../../shared/content.ts'

const content = contentSchema.parse(JSON.parse(readFileSync('content/site.json', 'utf8')))
const icons = JSON.parse(readFileSync('content/technology-icons.json', 'utf8')) as Record<string, {type:string; path?:string; source:string; license:string; usedBy:Record<string,string>}>
const expected: [string,string,string][] = [
  ['languages','Kotlin|Java|Python|SQL',''],
  ['backend','Spring Boot|Spring Security|Spring Data JPA|Hibernate|QueryDSL','Spring for GraphQL|Spring Cloud OpenFeign|JWT'],
  ['database','MySQL|MariaDB|PostgreSQL|Redis|Flyway','Alembic'],
  ['integration','REST API|GraphQL|OpenAPI|OAuth 2.0|WebSocket','SSE|Swagger UI|GraphiQL|Firebase Cloud Messaging|Samsung SmartThings API|Discord API|GitHub API|GitHub Apps|Webhooks'],
  ['infrastructure','Ubuntu|Docker|Docker Compose|Nginx|GitHub Actions',"Linux|Caddy|Cloudflare|Cloudflare Tunnel|Let's Encrypt|Vercel|SSH|systemd"],
  ['monitoring','Prometheus|Grafana|Node Exporter|Spring Boot Actuator|Micrometer',''],
  ['testing','JUnit 5|MockK|Testcontainers|ktlint|Playwright','pytest|Vitest|detekt|Ruff|mypy|ESLint|Prettier'],
  ['build','Gradle|Gradle Kotlin DSL|npm|pip|Maven Central','venv|Gradle Plugin Portal'],
  ['version-control','Git|GitHub|GitHub CLI|Git Worktree',''],
  ['environment','IntelliJ IDEA|Visual Studio Code|PowerShell|Git Bash|Chrome DevTools','Eclipse IDE'],
  ['ai','OpenAI Codex|Claude Code',''],
  ['collaboration','Notion|Figma|Discord|ERDCloud|Slack','GitHub Issues|GitHub Pull Requests'],
  ['robotics','Unitree SDK|Cyclone DDS|Unitree Go2 EDU',''],
]

test('personal Uses inventory matches the approved 13/91/58/33 selection', () => {
  const groups = content.uses ?? []
  assert.equal(groups.length, 13)
  assert.deepEqual(groups.map(group => group.id), expected.map(([id]) => id))
  let featured = 0, additional = 0
  for (const [index, group] of groups.entries()) {
    const entries = group.items.map(item => { assert.equal(typeof item, 'object'); return item as Exclude<typeof item,string> })
    const reps = entries.filter(item => item.featured).map(item => item.name)
    const more = entries.filter(item => !item.featured).map(item => item.name)
    assert.deepEqual(reps, expected[index][1].split('|'))
    assert.deepEqual(more, expected[index][2] ? expected[index][2].split('|') : [])
    assert.ok(reps.length <= 5)
    featured += reps.length; additional += more.length
  }
  assert.deepEqual([featured,additional,featured+additional],[58,33,91])
  assert.ok(!groups.some(group => /frontend/i.test(group.id)))
  assert.ok(groups.some(group => group.items.some(item => typeof item !== 'string' && item.name === 'Slack')))
})

test('every technology icon is a local licensed asset or semantic fallback', () => {
  const entries = (content.uses ?? []).flatMap(group => group.items).filter(item => typeof item !== 'string')
  for (const entry of entries) {
    const icon = icons[entry.icon]
    assert.ok(icon, entry.name)
    assert.ok(icon.usedBy[entry.name], entry.name)
    assert.ok(icon.source && icon.license, entry.name)
    if (icon.type === 'asset') {
      assert.match(icon.path ?? '', /^\/images\/technologies\/[a-z0-9-]+\.svg$/)
      assert.match(icon.source, /^https:\/\/github\.com\//)
      const file = `public${icon.path}`
      assert.ok(existsSync(file), file)
      const svg = readFileSync(file,'utf8')
      assert.match(svg, /<svg\b/)
      assert.match(svg, /viewBox=/)
      assert.doesNotMatch(svg, /<script\b|\bon\w+\s*=|<foreignObject\b|\b(?:href|src)\s*=\s*["'](?:https?:|data:|\/\/)/i)
    } else assert.match(entry.icon, /^semantic:/)
  }
})

test('hidden technology entries are excluded without affecting project stacks', () => {
  const edited = structuredClone(content)
  const entry = edited.uses?.[0].items[0]
  if (entry && typeof entry !== 'string') entry.published = false
  const filtered = publicContent(edited)
  assert.equal(filtered.uses?.[0].items.length, content.uses![0].items.length-1)
  assert.deepEqual(filtered.projects[0].technologyGroups, content.projects[0].technologyGroups)
})

test('all five project technology stacks have intentional local or semantic marks', () => {
  const names = new Map<string,string>()
  for (const [key, icon] of Object.entries(icons)) for (const name of Object.keys(icon.usedBy)) names.set(name,key)
  for (const project of content.projects.filter((item) => item.category === 'main')) {
    for (const name of project.technologyGroups?.flatMap((group) => group.items) ?? []) {
      const key = names.get(name)
      assert.ok(key, `${project.slug}: ${name}`)
      const icon = icons[key]
      if (icon.type === 'asset') {
        assert.ok(existsSync(`public${icon.path}`), `${project.slug}: ${name}`)
        assert.ok(icon.source && icon.license)
      } else assert.match(key, /^semantic:/)
    }
  }
  assert.ok(existsSync('public/images/technologies/apple.svg'))
  assert.ok(existsSync('public/images/technologies/googleplay.svg'))
})

test('AI TECH+ 2025 is localized and existing events remain', () => {
  const event = content.events?.find(item => item.id === 'ai-tech-plus-2025')
  assert.deepEqual([event?.year,event?.title,event?.titleEn,event?.role,event?.roleEn],[2025,'AI TECH+ 2025','AI TECH+ 2025','부스 운영','Booth operator'])
  assert.equal(content.events?.length,6)
})
