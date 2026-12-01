import { test, expect } from '@playwright/test'

const slugs = ['goms','washer','gsmc','gsmsv','poppy']

test('approved homepage content and social actions', async ({ page, context }) => {
  await page.goto('/')
  expect(await page.locator('main > section').evaluateAll((items) => items.map((item) => item.id))).toEqual(['top','about','now','projects','journey','side','oss','events','interests','uses','connect'])
  await expect(page.locator('.now-list li')).toHaveCount(4)
  await expect(page.locator('.project-row')).toHaveCount(5)
  await expect(page.locator('.side-list details')).toHaveCount(9)
  await expect(page.locator('.contributions li')).toHaveCount(6)
  await expect(page.locator('.event-list li')).toHaveCount(5)
  await expect(page.locator('.interest-list li')).toHaveCount(6)
  await expect(page.locator('.uses-disclosure')).not.toHaveAttribute('open', '')
  await expect(page.locator('a[href="https://www.instagram.com/exi_jn/"]')).toHaveCount(2)
  await expect(page.locator('a[href*="instagram.com/exijn"]')).toHaveCount(0)
  await expect(page.locator('.hero-links .brand-icon')).toHaveCount(4)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: /Discord.*복사/ }).click()
  await expect(page.getByRole('status')).toContainText('Discord 사용자명을 복사했습니다')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('e.jxn_2')
  await page.locator('.uses-disclosure summary').click()
  await expect(page.locator('.uses-disclosure')).toHaveAttribute('open', '')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('localized detail routes and static assets work directly', async ({ page, request }) => {
  for (const slug of slugs) for (const prefix of ['', '/en']) {
    const url = `${prefix}/projects/${slug}`
    const response = await page.goto(url)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(new RegExp(slug, 'i'))
    await expect(page.locator('html')).toHaveAttribute('lang', prefix ? 'en' : 'ko')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://exijn.com${url}`)
    await expect(page.locator('.project-detail-heading img')).toHaveAttribute('src', `/images/projects/${slug}-logo.png`)
    await expect(page.locator('.project-mockup img')).toHaveAttribute('src', `/images/projects/${slug}-mockup.png`)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
  for (const slug of slugs) for (const kind of ['logo','mockup']) {
    const response = await request.get(`/images/projects/${slug}-${kind}.png`)
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('image/png')
  }
  expect((await request.get('/projects/unknown')).status()).toBe(404)
})

test('language, theme, toc, and reduced motion remain accessible', async ({ page }) => {
  await page.goto('/projects/goms')
  await page.getByRole('link', { name: 'EN', exact: true }).click()
  await expect(page).toHaveURL(/\/en\/projects\/goms$/)
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('dark')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.goto('/en')
  if ((page.viewportSize()?.width ?? 0) > 1050) {
    await expect(page.locator('.profile-toc')).toBeVisible()
    await page.locator('.profile-toc a[href="#projects"]').click()
  } else if ((page.viewportSize()?.width ?? 0) <= 700) {
    await page.locator('.mobile-menu-button').click()
    await page.locator('.mobile-nav a[href="#projects"]').click()
  } else {
    await page.locator('.desktop-nav a[href="#projects"]').click()
  }
  await expect(page).toHaveURL(/#projects$/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(page.locator('.reveal-pending')).toHaveCount(0)
  await expect(page.locator('#projects')).toBeVisible()
})
