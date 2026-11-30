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
  const before = await page.locator('#projects').evaluate((section) => section.getBoundingClientRect().top)
  await page.getByRole('button', { name: 'EN', exact: true }).click()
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
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#202124')
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(850)
  await page.screenshot({ path: `${screenshotDir}/${testInfo.project.name}-en-dark-hero.png` })
  await page.screenshot({ path: `${screenshotDir}/${testInfo.project.name}-en-dark-full.png`, fullPage: true })
  if (['390px', '1440px'].includes(testInfo.project.name)) {
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.getByRole('combobox', { name: 'Theme' }).selectOption('system')
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#202124')
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f3f4f6')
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

test('scroll motion unfolds and folds in both directions', async ({ page }) => {
  await page.goto('/')
  const progress = () => page.locator('#projects').evaluate((node) => Number(node.style.getPropertyValue('--progress')))
  await page.evaluate(() => document.getElementById('projects')!.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await expect.poll(progress).toBeGreaterThan(.9)
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await expect.poll(progress).toBeLessThan(.1)
  await page.evaluate(() => document.getElementById('projects')!.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await expect.poll(progress).toBeGreaterThan(.9)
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
