import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync, mkdirSync } from 'node:fs'
import { contentSchema, publicContent } from '../shared/content'

const content = publicContent(contentSchema.parse(JSON.parse(readFileSync('content/site.json', 'utf8'))))
const screenshotDir = 'docs/screenshots/mission'

test('profile, projects, links, responsive layout and accessibility', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('한의준')
  await expect(page.locator('.portrait-frame img')).toHaveAttribute('src', '/images/profile/profile-portrait.webp')
  await expect(page.locator('.project-row')).toHaveCount(5)
  await expect(page.locator('.side-list details')).toHaveCount(3)
  await expect(page.getByRole('link', { name: /포트폴리오 PDF/ })).toHaveCount(content.profile.portfolio.url ? 1 : 0)
  await expect(page.locator('#writing')).toHaveCount(0)
  await expect(page.locator('#interests')).toHaveCount(0)
  const layout = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    portraitRatio: Number((document.querySelector('.portrait-frame')!.getBoundingClientRect().width / document.querySelector('.portrait-frame')!.getBoundingClientRect().height).toFixed(2)),
    unsafe: [...document.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]')].filter((a) => !a.rel.includes('noopener') || !a.rel.includes('noreferrer')).length,
    broken: [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].filter((a) => !document.getElementById(a.hash.slice(1))).length,
  }))
  expect(layout).toEqual({ overflow: false, portraitRatio: .75, unsafe: 0, broken: 0 })
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0)
  await expect(page.locator('a[href*="manage"],a[href*="private-assets"]')).toHaveCount(0)
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
  expect(errors).toEqual([])
  mkdirSync(screenshotDir, { recursive: true })
  await page.waitForTimeout(850)
  await page.screenshot({ path: `${screenshotDir}/${testInfo.project.name}-ko-light-hero.png` })
  await page.screenshot({ path: `${screenshotDir}/${testInfo.project.name}-ko-light-full.png`, fullPage: true })
})

test('language, theme, contact actions and expandable projects', async ({ page, context }, testInfo) => {
  mkdirSync(screenshotDir, { recursive: true })
  await page.goto('/')
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto' })
  await page.locator('#projects').scrollIntoViewIfNeeded()
  await page.locator('#projects').evaluate((section) => {
    scrollTo({ top: scrollY + section.getBoundingClientRect().top - innerHeight * .25, behavior: 'instant' })
  })
  // Keyboard activation preserves the current scroll position before the language handler runs.
  await page.getByRole('button', { name: 'EN', exact: true }).evaluate((button) => (button as HTMLButtonElement).focus({ preventScroll: true }))
  const before = await page.locator('#projects').evaluate((section) => section.getBoundingClientRect().top)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/en(?:#|$)/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Euijun Han')
  await expect(page.locator('.portrait-frame img')).toHaveAttribute('alt', 'Portrait of Euijun Han')
  await expect(page.locator('.project-row').first()).toContainText('A school outing pass service')
  expect(Math.abs((await page.locator('#projects').evaluate((section) => section.getBoundingClientRect().top)) - before)).toBeLessThan(16)
  await page.reload()
  await expect(page).toHaveTitle('Euijun Han · Student · Backend Developer')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://exijn.com/en')
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('dark')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#26272b')
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(850)
  await page.screenshot({ path: `${screenshotDir}/${testInfo.project.name}-en-dark-hero.png` })
  await page.screenshot({ path: `${screenshotDir}/${testInfo.project.name}-en-dark-full.png`, fullPage: true })
  if (['390px', '1440px'].includes(testInfo.project.name)) {
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.getByRole('combobox', { name: 'Theme' }).selectOption('system')
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#26272b')
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#edeef0')
    await page.getByRole('combobox', { name: 'Theme' }).selectOption('dark')
  }
  const first = page.locator('.side-list details').first()
  await first.locator('summary').click()
  await expect(first).toHaveAttribute('open', '')
  await expect(first.getByRole('link', { name: /Repository/ })).toBeVisible()
  if (['390px', '1440px'].includes(testInfo.project.name)) {
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
    await page.waitForTimeout(320)
    await page.screenshot({ path: `${screenshotDir}/${testInfo.project.name}-en-dark-side-open.png` })
  }
  await first.locator('summary').press('Enter')
  await expect(first).not.toHaveAttribute('open', '')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: 'Copy email' }).click()
  await expect(page.getByRole('status')).toContainText('Email copied')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(content.profile.email)
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save contact' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('Euijun-Han.vcf')
  const vcard = readFileSync(await download.path()!, 'utf8')
  expect(vcard).toContain('FN:한의준')
  expect(vcard).toContain(content.profile.email)
  expect(vcard).not.toContain('TEL:')
  await page.getByRole('button', { name: 'Share profile' }).click()
  await expect(page.getByRole('status')).toContainText('Profile link copied')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('https://exijn.com/en')
  await page.evaluate(() => Object.defineProperty(navigator.clipboard, 'writeText', { configurable: true, value: async () => { throw new Error('Clipboard blocked') } }))
  await page.getByRole('button', { name: 'Copy email' }).click()
  await expect(page.getByRole('status')).toContainText('Could not copy')
  await page.getByRole('button', { name: 'Share profile' }).click()
  await expect(page.getByRole('status')).toContainText('Could not share')
})

test('project parts assemble independently, settle, and reverse at the same scroll positions', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.profile-site')).toHaveAttribute('data-motion-ready', 'true')
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto' })
  const position = async (edge: 'top' | 'bottom', ratio: number) => {
    await page.locator('.project-row').first().evaluate((row, { edge, ratio }) => {
      scrollTo({ top: scrollY + row.getBoundingClientRect()[edge] - innerHeight * ratio, behavior: 'instant' })
    }, { edge, ratio })
    await page.waitForTimeout(100)
  }
  const sample = () => page.locator('.project-row').first().evaluate((row) => {
    const offset = (selector: string) => {
      const element = row.querySelector(selector)!
      const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform)
      return { x: matrix.m41, y: matrix.m42 }
    }
    return { heading: offset('.project-heading'), description: offset('.project-info > p'), actions: offset('.project-actions') }
  })
  await position('top', .88)
  const approaching = await sample()
  expect(approaching.heading.x).toBeLessThan(-5)
  await position('top', .7)
  const assembling = await sample()
  expect(assembling.description.y).toBeGreaterThan(6)
  await position('top', .52)
  const linksAssemble = await sample()
  expect(linksAssemble.actions.x).toBeGreaterThan(1.5)
  await position('top', .4)
  const reading = await sample()
  for (const part of Object.values(reading)) { expect(Math.abs(part.x)).toBeLessThan(2); expect(Math.abs(part.y)).toBeLessThan(2) }
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
  await expect(page.locator('.project-row').first().getByRole('link')).toBeVisible()
  await position('bottom', .12)
  const leaving = await sample()
  expect(leaving.heading.x).toBeLessThan(-5)
  expect(leaving.description.y).toBeLessThan(-5)
  expect(leaving.actions.x).toBeGreaterThan(5)
  await position('top', .4)
  const restored = await sample()
  for (const key of ['heading', 'description', 'actions'] as const) {
    expect(Math.abs(restored[key].x - reading[key].x)).toBeLessThan(2)
    expect(Math.abs(restored[key].y - reading[key].y)).toBeLessThan(2)
  }
  await position('top', .88)
  const reversed = await sample()
  expect(Math.abs(reversed.heading.x - approaching.heading.x)).toBeLessThan(3)
})

test('hero reassembles and journey line reverses on scroll', async ({ page }) => {
  test.skip(![390, 1440].includes(page.viewportSize()?.width ?? 0))
  await page.goto('/')
  await expect(page.locator('.profile-site')).toHaveAttribute('data-motion-ready', 'true')
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto' })
  const hero = () => page.evaluate(() => {
    const x = (selector: string) => new DOMMatrixReadOnly(getComputedStyle(document.querySelector(selector)!).transform).m41
    return { portrait: x('.portrait-motion'), name: x('.name-reveal') }
  })
  const top = await hero()
  expect(Math.abs(top.portrait)).toBeLessThan(2)
  expect(Math.abs(top.name)).toBeLessThan(2)
  await page.locator('#top').evaluate((section) => scrollTo({ top: scrollY + section.getBoundingClientRect().bottom - innerHeight * .18, behavior: 'instant' }))
  await page.waitForTimeout(100)
  const separated = await hero()
  expect(separated.portrait).toBeLessThan(-5)
  expect(separated.name).toBeGreaterThan(5)
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(100)
  const returned = await hero()
  expect(Math.abs(returned.portrait)).toBeLessThan(2)
  expect(Math.abs(returned.name)).toBeLessThan(2)

  const line = () => page.locator('.journey-list').evaluate((node) => Number(node.style.getPropertyValue('--journey-line')))
  const journeyPosition = async (edge: 'top' | 'bottom', ratio: number) => {
    await page.locator('#journey').evaluate((section, { edge, ratio }) => scrollTo({ top: scrollY + section.getBoundingClientRect()[edge] - innerHeight * ratio, behavior: 'instant' }), { edge, ratio })
    await page.waitForTimeout(100)
  }
  await journeyPosition('top', .9)
  const before = await line()
  await journeyPosition('top', .25)
  const middle = await line()
  await journeyPosition('bottom', .28)
  const complete = await line()
  expect(before).toBeLessThan(.1)
  expect(middle).toBeGreaterThan(before + .25)
  expect(complete).toBeGreaterThan(.9)
  await journeyPosition('top', .25)
  expect(Math.abs((await line()) - middle)).toBeLessThan(.08)
})

test('side projects open and close through rapid keyboard toggles', async ({ page }) => {
  test.skip(![390, 1440].includes(page.viewportSize()?.width ?? 0))
  await page.goto('/')
  const details = page.locator('.side-list details').first()
  const summary = details.locator('summary')
  await summary.scrollIntoViewIfNeeded()
  await summary.focus()
  await summary.press('Enter')
  await summary.press('Enter')
  await summary.press('Enter')
  await expect(summary).toHaveAttribute('aria-expanded', 'true')
  await expect(details).toHaveAttribute('open', '')
  await page.waitForTimeout(400)
  await expect(details.getByRole('link', { name: /저장소/ })).toBeVisible()
  await summary.press('Enter')
  await expect(summary).toHaveAttribute('aria-expanded', 'false')
  await expect(details).not.toHaveAttribute('open', '')
  await expect(details.getByRole('link')).toBeHidden()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await summary.press('Enter')
  await expect(details).toHaveAttribute('open', '')
  await summary.press('Enter')
  await expect(details).not.toHaveAttribute('open', '')
})

test('English motion remains contained in a short mobile landscape viewport', async ({ page }) => {
  test.skip(page.viewportSize()?.width !== 390)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/en')
  await expect(page.locator('.profile-site')).toHaveAttribute('data-motion-ready', 'true')
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(await page.locator('.portrait-frame').evaluate((frame) => frame.getBoundingClientRect().width / frame.getBoundingClientRect().height)).toBeCloseTo(.75, 2)
  await page.locator('#projects').evaluate((section) => scrollTo({ top: scrollY + section.getBoundingClientRect().top - innerHeight * .5, behavior: 'instant' }))
  await page.waitForTimeout(120)
  await expect(page.locator('.project-row').first().getByRole('heading', { level: 3 })).toBeVisible()
  await expect(page.locator('.project-row').first().getByRole('link')).toBeVisible()
  expect(errors).toEqual([])
})

test('entrance assembles independently and does not replay on language or theme changes', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 390)
  await page.addInitScript(() => {
    const names: string[] = []
    Object.assign(window, { entranceEvents: names })
    document.addEventListener('animationstart', (event) => names.push(event.animationName))
  })
  await page.route('**/profile-portrait.webp', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 900))
    await route.continue()
  })
  await page.goto('/en', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Euijun Han')
  await expect(page.getByRole('button', { name: 'Copy email' })).toBeVisible()
  const portraitBefore = await page.locator('.portrait-frame').boundingBox()
  await page.waitForTimeout(1100)
  await expect.poll(() => page.evaluate(() => (window as typeof window & { entranceEvents: string[] }).entranceEvents.filter((name) => name === 'link-assemble').length)).toBeGreaterThanOrEqual(3)
  expect(await page.evaluate(() => (window as typeof window & { entranceEvents: string[] }).entranceEvents)).toEqual(expect.arrayContaining(['header-assemble', 'card-assemble', 'photo-assemble', 'name-assemble', 'action-assemble']))
  const portraitAfter = await page.locator('.portrait-frame').boundingBox()
  expect(Math.abs((portraitAfter?.width ?? 0) - (portraitBefore?.width ?? 0))).toBeLessThan(.1)
  expect(Math.abs((portraitAfter?.height ?? 0) - (portraitBefore?.height ?? 0))).toBeLessThan(.1)
  await expect.poll(() => page.locator('.portrait-frame img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  const before = await page.evaluate(() => (window as typeof window & { entranceEvents: string[] }).entranceEvents.length)
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('dark')
  await page.getByRole('button', { name: 'KO', exact: true }).click()
  await page.waitForTimeout(200)
  expect(await page.evaluate(() => (window as typeof window & { entranceEvents: string[] }).entranceEvents.length)).toBe(before)
  await page.goBack()
  await expect(page).toHaveURL(/\/en$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Euijun Han')
})

test('keyboard navigation and reduced motion remain usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: '본문으로 바로가기' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
  await expect(page.locator('.unfold-inner').first()).toHaveCSS('opacity', '1')
  await expect(page.locator('.assembly').first()).toHaveCSS('animation-duration', '1e-05s')
  await expect(page.locator('.name-mask')).toHaveCSS('clip-path', 'none')
  await expect(page.locator('.project-row .project-heading').first()).toHaveCSS('transform', 'none')
  expect(await page.locator('.journey-list').evaluate((node) => new DOMMatrixReadOnly(getComputedStyle(node, '::before').transform).m22)).toBe(1)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(page.locator('.profile-site')).toHaveAttribute('data-motion-ready', 'true')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.profile-site')).not.toHaveAttribute('data-motion-ready', 'true')
  if ((page.viewportSize()?.width ?? 0) <= 700) {
    const menu = page.locator('.mobile-menu-button')
    await menu.click()
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
    await page.locator('#profile-mobile-menu a[href="#projects"]').click()
    await expect(page).toHaveURL(/#projects$/)
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
  } else {
    await page.locator('.desktop-nav a[href="#projects"]').click()
    await expect(page).toHaveURL(/#projects$/)
  }
})
