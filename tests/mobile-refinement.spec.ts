import { expect, test } from '@playwright/test'

test.use({ hasTouch: true })

test('hero groups editable school and department without clipping or duplicate enrollment', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 390)
  for (const [path, school, detail] of [
    ['/', '광주소프트웨어마이스터고등학교', '소프트웨어개발과 · 재학'],
    ['/en', 'Gwangju Software Meister High School', 'Software Development · Student'],
  ]) {
    await page.goto(path)
    const lines = page.locator('.hero-copy .eyebrow > span')
    await expect(lines).toHaveText([school, detail])
    const layout = await page.evaluate(() => {
      const [school, detail] = [...document.querySelectorAll('.hero-copy .eyebrow > span')]
      const card = document.querySelector('.hero-card')!.getBoundingClientRect()
      const actions = document.querySelector('.quick-actions')!.getBoundingClientRect()
      const a = school.getBoundingClientRect(), b = detail.getBoundingClientRect()
      return { secondBelow: b.top >= a.bottom, withinCard: a.left >= card.left && a.right <= card.right && b.right <= card.right, actionsWithinCard: actions.bottom <= card.bottom + 1, overflow: document.documentElement.scrollWidth - innerWidth }
    })
    expect(layout.secondBelow).toBe(true)
    expect(layout.withinCard).toBe(true)
    expect(layout.actionsWithinCard).toBe(true)
    expect(layout.overflow).toBeLessThanOrEqual(0)
  }
})

test('mobile identity stays readable and key actions fit without overlap', async ({ page }) => {
  test.skip(![320, 375, 390, 430].includes(page.viewportSize()?.width ?? 0))
  await page.goto('/')
  await expect(page.locator('#profile-name')).toHaveText('한의준')
  await expect(page.locator('.hero-leadership')).toContainText('제9대 전교 학생회장')
  await expect(page.locator('.hero-intro')).toHaveText('서비스를 만들고, 팀과 함께 성장합니다.')
  await expect(page.locator('.portrait-frame img')).toBeVisible()
  await expect(page.locator('.hero-social-row')).toHaveCount(5)
  await expect(page.locator('.quick-actions button')).toHaveCount(3)
  const geometry = await page.evaluate(() => {
    const card = document.querySelector('.hero-card')!.getBoundingClientRect()
    const children = [...document.querySelectorAll('.hero-main, .hero-social-panel, .quick-actions')].map((item) => item.getBoundingClientRect())
    const portrait = document.querySelector('.portrait-frame')!.getBoundingClientRect()
    return { cardHeight: card.height, outside: children.some((r) => r.left < card.left - 1 || r.right > card.right + 1 || r.bottom > card.bottom + 1), portraitRatio: portrait.width / portrait.height, overflow: document.documentElement.scrollWidth - innerWidth }
  })
  expect(geometry.outside).toBe(false)
  expect(geometry.overflow).toBeLessThanOrEqual(0)
  expect(geometry.portraitRatio).toBeCloseTo(.75, 1)
  if (page.viewportSize()?.width === 320) expect(geometry.cardHeight).toBeLessThan(760)
})

test('primary mobile links and language controls offer comfortable, separate targets', async ({ page }) => {
  test.skip(![320, 375, 390, 430].includes(page.viewportSize()?.width ?? 0))
  await page.goto('/')
  for (const selector of ['#projects .project-actions a', '#events .event-project-link', '.portfolio-actions a', '.quick-actions button', '.language-control button']) {
    const rectangles = await page.locator(selector).evaluateAll((items) => items.map((item) => { const r = item.getBoundingClientRect(); return { width: r.width, height: r.height } }))
    expect(rectangles.length).toBeGreaterThan(0)
    for (const r of rectangles) {
      expect(r.height, selector).toBeGreaterThanOrEqual(43)
      if (selector === '.language-control button') expect(r.width).toBeGreaterThanOrEqual(43)
    }
  }
  const overlap = await page.evaluate(() => {
    const items = [...document.querySelectorAll('.header-controls button')].filter((item) => item.getBoundingClientRect().width > 0)
    return items.some((a, i) => items.slice(i + 1).some((b) => { const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); return x.left < y.right && x.right > y.left && x.top < y.bottom && x.bottom > y.top }))
  })
  expect(overlap).toBe(false)
})

test('menu shadow follows actual overflow, scroll, and live viewport changes', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 320)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await page.locator('.mobile-menu-button').click()
  await expect(page.locator('.mobile-nav')).toHaveClass(/has-more-below/)
  await page.locator('.mobile-nav').evaluate((node) => { node.scrollTop = node.scrollHeight })
  await expect(page.locator('.mobile-nav')).not.toHaveClass(/has-more-below/)
  await expect(page.locator('.mobile-nav')).toHaveClass(/has-more-above/)
  await page.locator('.mobile-nav').evaluate((node) => { node.scrollTop = 0 })
  await expect(page.locator('.mobile-nav')).toHaveClass(/has-more-below/)
  await page.setViewportSize({ width: 320, height: 932 })
  await expect(page.locator('.mobile-nav')).not.toHaveClass(/has-more-below/)
  await page.setViewportSize({ width: 320, height: 568 })
  await expect(page.locator('.mobile-nav')).toHaveClass(/has-more-below/)
  await page.keyboard.press('Escape')
  await expect(page.locator('.mobile-nav')).toHaveCount(0)
})

test('upper project navigation respects endpoints and keeps bottom return centered', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 390)
  const slugs = ['goms', 'washer', 'gsmc', 'gsmsv', 'poppy']
  for (const [index, slug] of slugs.entries()) {
    await page.goto(`/projects/${slug}`)
    await expect(page.locator('.project-quick-nav')).toBeVisible()
    await expect(page.locator('.project-quick-count')).toHaveText(`${index + 1} / 5`)
    await expect(page.locator('.project-quick-nav a')).toHaveCount(index === 0 || index === 4 ? 1 : 2)
    if (index > 0) await expect(page.locator('.project-quick-nav > div:first-child a')).toHaveAttribute('href', `/projects/${slugs[index - 1]}`)
    if (index < 4) await expect(page.locator('.project-quick-nav > div:last-child a')).toHaveAttribute('href', `/projects/${slugs[index + 1]}`)
    await expect(page.locator('.pagination-all a')).toHaveAttribute('href', '/#projects')
  }
  await page.goto('/projects/goms?from=events&event=softwave')
  await page.locator('.project-quick-nav > div:last-child a').click()
  await expect(page).toHaveURL(/\/projects\/washer\?from=events&event=softwave$/)
  await expect(page.locator('.pagination-all a')).toHaveAttribute('href', '/#event-softwave')
})

test('mobile project rows group identity and use full-width descriptions', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 390)
  await page.goto('/#projects')
  const rows = page.locator('#projects .project-row')
  await expect(rows).toHaveCount(5)
  await expect(rows.locator('.project-identity h3')).toHaveText(['GOMS', 'Washer', 'GSMC', 'GSMSV', 'Poppy'])
  await expect(rows.nth(3).locator('.project-status-mobile')).toHaveText('V2 개발 중')
  const geometry = await rows.evaluateAll((items) => items.map((row) => {
    const box = (selector: string) => row.querySelector(selector)!.getBoundingClientRect()
    const rowBox = row.getBoundingClientRect()
    const logo = box('.project-logo')
    const identity = box('.project-identity')
    const description = box('.project-description')
    const metadata = [...row.querySelectorAll('.project-meta span')].filter((span) => getComputedStyle(span).display !== 'none').map((span) => ({ text: span.textContent?.trim(), top: span.getBoundingClientRect().top }))
    const action = box('.project-actions a')
    return { row: { left: rowBox.left, right: rowBox.right }, logo: { width: logo.width, height: logo.height, center: logo.top + logo.height / 2 }, identity: { left: identity.left, center: identity.top + identity.height / 2 }, description: { left: description.left, right: description.right, top: description.top }, metadata, action: { right: action.right, top: action.top, height: action.height }, status: getComputedStyle(row.querySelector('.project-status-mobile')!).display }
  }))
  for (const row of geometry) {
    expect(row.logo.width).toBeGreaterThanOrEqual(44)
    expect(row.logo.height).toBeGreaterThanOrEqual(44)
    expect(Math.abs(row.logo.center - row.identity.center)).toBeLessThan(4)
    expect(row.identity.left).toBeGreaterThan(row.logo.width + row.row.left)
    expect(Math.abs(row.description.left - row.row.left)).toBeLessThan(2)
    expect(Math.abs(row.description.right - row.row.right)).toBeLessThan(2)
    expect(row.description.top).toBeGreaterThan(row.logo.center)
    expect(row.metadata).toHaveLength(2)
    expect(row.metadata[1].top).toBeGreaterThan(row.metadata[0].top)
    expect(row.metadata.every((item) => !item.text?.startsWith('·'))).toBe(true)
    expect(Math.abs(row.action.right - row.row.right)).toBeLessThan(2)
    expect(row.action.top).toBeGreaterThan(row.metadata[1].top)
    expect(row.action.height).toBeGreaterThanOrEqual(43)
    expect(row.status).not.toBe('none')
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await rows.first().locator('.project-actions a').click()
  await expect(page).toHaveURL(/\/projects\/goms$/)
})

test('English project descriptions and desktop project arrangement remain readable', async ({ page }) => {
  test.skip(![390, 1440].includes(page.viewportSize()?.width ?? 0))
  await page.goto('/en#projects')
  const rows = page.locator('#projects .project-row')
  await expect(rows).toHaveCount(5)
  await expect(rows.nth(3).locator('.project-status-mobile')).toHaveText('V2 In Development')
  const geometry = await rows.evaluateAll((items) => items.map((row) => {
    const outer = row.getBoundingClientRect()
    const logo = row.querySelector('.project-logo')!.getBoundingClientRect()
    const description = row.querySelector('.project-description')!.getBoundingClientRect()
    const action = row.querySelector('.project-actions a')!.getBoundingClientRect()
    return { outerLeft: outer.left, outerRight: outer.right, logoRight: logo.right, descriptionLeft: description.left, descriptionRight: description.right, descriptionHeight: description.height, actionLeft: action.left, actionRight: action.right }
  }))
  if (page.viewportSize()?.width === 390) {
    for (const row of geometry) {
      expect(Math.abs(row.descriptionLeft - row.outerLeft)).toBeLessThan(2)
      expect(Math.abs(row.descriptionRight - row.outerRight)).toBeLessThan(2)
      expect(Math.abs(row.actionRight - row.outerRight)).toBeLessThan(2)
    }
    expect(geometry[1].descriptionHeight).toBeGreaterThan(25)
    expect(geometry[4].descriptionHeight).toBeGreaterThan(25)
  } else {
    for (const row of geometry) {
      expect(row.descriptionLeft).toBeGreaterThan(row.logoRight)
      expect(row.actionLeft).toBeGreaterThan(row.descriptionRight)
    }
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('event years have distinct headings without changing the event rows', async ({ page }) => {
  test.skip(![390, 1440].includes(page.viewportSize()?.width ?? 0))
  await page.goto('/#events')
  const groups = page.locator('#events .event-years > div')
  await expect(groups).toHaveCount(2)
  await expect(groups.locator('h3')).toHaveText(['2026', '2025'])
  await expect(page.locator('#events .event-list li')).toHaveCount(6)
  const geometry = await groups.evaluateAll((items) => items.map((group) => {
    const heading = group.querySelector('h3')!
    const style = getComputedStyle(heading)
    const divider = getComputedStyle(heading, '::after')
    const outer = group.getBoundingClientRect()
    const headingBox = heading.getBoundingClientRect()
    const links = [...group.querySelectorAll('.event-project-link')].map((link) => link.getBoundingClientRect().height)
    return { top: outer.top, bottom: outer.bottom, left: outer.left, headingTop: headingBox.top, fontSize: parseFloat(style.fontSize), weight: Number(style.fontWeight), dividerWidth: parseFloat(divider.width), dividerHeight: parseFloat(divider.height), links }
  }))
  for (const group of geometry) {
    expect(group.fontSize).toBeGreaterThanOrEqual(22)
    expect(group.fontSize).toBeLessThanOrEqual(24)
    expect(group.weight).toBeGreaterThanOrEqual(700)
    expect(group.dividerWidth).toBeGreaterThan(20)
    expect(group.dividerHeight).toBeGreaterThan(0)
  }
  if (page.viewportSize()?.width === 390) {
    const gap = geometry[1].top - geometry[0].bottom
    expect(gap).toBeGreaterThanOrEqual(36)
    expect(gap).toBeLessThanOrEqual(44)
    expect(Math.abs(geometry[0].left - geometry[1].left)).toBeLessThan(2)
    expect(geometry.flatMap((group) => group.links).every((height) => height >= 43)).toBe(true)
  } else {
    expect(Math.abs(geometry[0].headingTop - geometry[1].headingTop)).toBeLessThan(2)
    expect(geometry[1].left).toBeGreaterThan(geometry[0].left)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})
