import { expect, test } from '@playwright/test'

test.use({ hasTouch: true })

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
