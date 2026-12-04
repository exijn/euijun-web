import { expect, test } from '@playwright/test'

test('WebKit iPhone hero keeps school and department on readable lines', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 })
  for (const [path, school, detail] of [
    ['/', '광주소프트웨어마이스터고등학교', '소프트웨어개발과 · 재학'],
    ['/en', 'Gwangju Software Meister High School', 'Software Development · Student'],
  ]) {
    await page.goto(path)
    const lines = page.locator('.hero-copy .eyebrow > span')
    await expect(lines).toHaveText([school, detail])
    const bounds = await lines.evaluateAll((items) => items.map((item) => { const r = item.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, right: r.right } }))
    expect(bounds[1].top).toBeGreaterThanOrEqual(bounds[0].bottom)
    expect(bounds[1].right).toBeLessThanOrEqual(393)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  }
})

test('WebKit direct routes, reloads, and history retain their distinct behavior', async ({ page }) => {
  await page.goto('/en/projects/goms')
  await expect(page.locator('.project-detail-heading h1')).toHaveText('GOMS')
  await page.goBack()
  await page.goForward()
  await expect(page).toHaveURL(/\/en\/projects\/goms$/)
  await page.reload()
  await expect(page).toHaveURL('http://localhost:4175/')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.goto('/en/uses')
  await expect(page.locator('.uses-full-page')).toBeVisible()
  await page.goto('/#events')
  await expect(page.locator('#events')).toBeInViewport()
})

test('WebKit event return restores its link and mobile project navigation', async ({ page }) => {
  await page.goto('/')
  await page.locator('#event-softwave .event-project-link').click()
  await expect(page).toHaveURL(/event=softwave/)
  await expect(page.locator('.project-quick-nav')).toBeVisible()
  await page.locator('.project-quick-nav > div:last-child a').click()
  await expect(page).toHaveURL(/\/projects\/washer\?from=events&event=softwave$/)
  await page.locator('.project-header-home').click()
  await expect(page.locator('#event-softwave .event-project-link')).toBeFocused()
  await expect(page.locator('#event-softwave')).toBeInViewport()
  await expect(page.locator('.profile-header')).not.toHaveClass(/is-hidden/)
})

test('WebKit mobile controls, disclosures, and responsive geometry work', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await expect(page.locator('.hero-leadership')).toContainText('제9대 전교 학생회장')
  await expect(page.locator('.language-control button').first()).toHaveJSProperty('clientWidth', 44)
  await page.locator('.mobile-menu-button').click()
  await expect(page.locator('.mobile-nav')).toHaveClass(/has-more-below/)
  await page.keyboard.press('Escape')
  await page.locator('.home-uses-disclosure > summary').click()
  await expect(page.locator('.home-uses-disclosure')).toHaveAttribute('open', '')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('.profile-header')).not.toHaveClass(/is-hidden/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('WebKit iPhone 15 Pro project rows keep identity, status, and actions aligned', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 })
  await page.goto('/#projects')
  const rows = page.locator('#projects .project-row')
  await expect(rows).toHaveCount(5)
  const boxes = await rows.evaluateAll((items) => items.map((row) => {
    const bounds = (selector: string) => row.querySelector(selector)!.getBoundingClientRect()
    const outer = row.getBoundingClientRect()
    const logo = bounds('.project-logo')
    const identity = bounds('.project-identity')
    const description = bounds('.project-description')
    const action = bounds('.project-actions a')
    return { outerLeft: outer.left, outerRight: outer.right, logoCenter: logo.top + logo.height / 2, identityCenter: identity.top + identity.height / 2, descriptionLeft: description.left, descriptionRight: description.right, actionRight: action.right, actionHeight: action.height }
  }))
  for (const box of boxes) {
    expect(Math.abs(box.logoCenter - box.identityCenter)).toBeLessThan(4)
    expect(Math.abs(box.descriptionLeft - box.outerLeft)).toBeLessThan(2)
    expect(Math.abs(box.descriptionRight - box.outerRight)).toBeLessThan(2)
    expect(Math.abs(box.actionRight - box.outerRight)).toBeLessThan(2)
    expect(box.actionHeight).toBeGreaterThanOrEqual(43)
  }
  await expect(rows.nth(3).locator('.project-status-mobile')).toHaveText('V2 개발 중')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('WebKit event year layout retains every internal event return target', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 })
  await page.goto('/#events')
  const years = page.locator('#events .event-years > div')
  await expect(years.locator('h3')).toHaveText(['2026', '2025'])
  const gap = await years.evaluateAll((groups) => groups[1].getBoundingClientRect().top - groups[0].getBoundingClientRect().bottom)
  expect(gap).toBeGreaterThanOrEqual(36)
  expect(gap).toBeLessThanOrEqual(44)
  const ids = await page.locator('#events li[id^="event-"]:has(a.event-project-link[href*="from=events"])').evaluateAll((items) => items.map((item) => item.id))
  expect(ids).toHaveLength(3)
  for (const id of ids) {
    await page.locator(`#${id} .event-project-link`).click()
    await expect(page).toHaveURL(new RegExp(`event=${id.slice('event-'.length)}`))
    await page.locator('.project-header-home').click()
    await expect(page.locator(`#${id} .event-project-link`)).toBeFocused()
    await expect(page.locator(`#${id}`)).toBeInViewport()
    const position = await page.evaluate((eventId) => ({ itemTop: document.getElementById(eventId)!.getBoundingClientRect().top, headerBottom: document.querySelector('.profile-header')!.getBoundingClientRect().bottom }), id)
    expect(position.itemTop).toBeGreaterThanOrEqual(position.headerBottom - 2)
    await expect(page.locator('.profile-header')).not.toHaveClass(/is-hidden/)
  }
})
