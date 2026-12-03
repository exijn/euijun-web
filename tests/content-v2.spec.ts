import { test, expect } from '@playwright/test'
import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const slugs = ['goms','washer','gsmc','gsmsv','poppy']

test('published portfolio, profile controls, section icons and language transition', async ({ page, request, context }) => {
  test.skip(![390, 1440].includes(page.viewportSize()?.width ?? 0))
  await page.goto('/')
  await expect(page.locator('#about + #portfolio')).toHaveCount(1)
  await expect(page.locator('#portfolio')).not.toContainText('준비 중')
  await expect(page.locator('#portfolio a[href="/portfolio/portfolio.pdf"]')).toHaveCount(2)
  await expect(page.getByRole('link', { name: '포트폴리오 보기' })).not.toHaveAttribute('download')
  await expect(page.getByRole('link', { name: '다운로드' })).toHaveAttribute('download', '한의준_Backend_Portfolio_2026_1203.pdf')
  if (page.viewportSize()?.width === 1440) {
    // Vercel serves public PDFs with an inline filename of portfolio.pdf. The explicit
    // download action must still preserve the owner-supplied meaningful filename.
    await page.route('**/portfolio/portfolio.pdf', (route) => route.fulfill({
      body: readFileSync('public/portfolio/portfolio.pdf'),
      contentType: 'application/pdf',
      headers: { 'content-disposition': 'inline; filename="portfolio.pdf"' },
    }))
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('link', { name: '다운로드' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('한의준_Backend_Portfolio_2026_1203.pdf')
    expect(createHash('sha256').update(readFileSync(await download.path())).digest('hex')).toBe('ba5c995908a1302e7029c288fe0ebf2862f109d418623c22b9c7ef054ba0970a')
  }
  await expect(page.locator('#portfolio')).toContainText('최근 수정 2026.12.03')
  await expect(page.locator('#portfolio')).toContainText('11.3MB')
  await expect(page.locator('#portfolio')).toContainText('11쪽')
  await expect(page.locator('.desktop-nav a[href="#portfolio"]')).toHaveCount(1)
  await expect(page.locator('.profile-toc a[href="#portfolio"]')).toHaveCount(1)
  await expect(page.locator('.section-title > svg')).toHaveCount(11)
  await expect(page.locator('.hero-card .quick-actions button')).toHaveCount(3)
  await expect(page.locator('.hero-social-row')).toHaveCount(5)
  await expect(page.locator('.hero-social-row .brand-icon')).toHaveCount(4)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const pdf = await request.get('/portfolio/portfolio.pdf')
  expect(pdf.status()).toBe(200)
  expect(pdf.headers()['content-type']).toContain('application/pdf')
  expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: '이메일 복사' }).click()
  await expect(page.getByRole('status')).toContainText('복사')
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page).toHaveURL(/\/en$/)
  await expect(page.locator('#portfolio')).not.toContainText('Coming soon')
  await expect(page.getByRole('link', { name: 'View Portfolio' })).toHaveAttribute('href', '/portfolio/portfolio.pdf')
  await expect(page.locator('#portfolio')).toContainText('Updated December 3, 2026')
  await expect(page.locator('#portfolio')).toContainText('11 pages')
  await expect(page.locator('#portfolio')).toContainText('Korean PDF')
  await expect(page.locator('.profile-site')).toHaveAttribute('data-language-phase', 'idle')
  await page.getByRole('button', { name: 'KO', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('#portfolio')).not.toContainText('준비 중')
})

test('homepage never automatically requests the large portfolio PDF', async ({ page, context }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 1440)
  const pdfRequests: string[] = []
  context.on('request', (req) => { if (req.url().includes('/portfolio/portfolio.pdf')) pdfRequests.push(req.url()) })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
  await page.waitForTimeout(300)
  expect(pdfRequests, 'ordinary homepage browsing must not fetch the PDF until the visitor clicks View/Download').toEqual([])
  const [popup] = await Promise.all([
    page.waitForEvent('popup').catch(() => null),
    page.getByRole('link', { name: '포트폴리오 보기' }).click(),
  ])
  expect(pdfRequests.length).toBeGreaterThan(0)
  await popup?.close()
})

test('project language changes keep the same service and update metadata without resetting scroll', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 1440)
  await page.goto('/projects/goms')
  await page.evaluate(() => scrollTo({ top: 420, behavior: 'instant' }))
  await expect(page.locator('.profile-header')).toHaveClass(/is-hidden/)
  await page.evaluate(() => scrollBy({ top: -100, behavior: 'instant' }))
  await expect(page.locator('.profile-header')).not.toHaveClass(/is-hidden/)
  await expect.poll(() => page.locator('.profile-header').evaluate((header) => header.getBoundingClientRect().top)).toBeGreaterThan(-1)
  const before = await page.evaluate(() => scrollY)
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page).toHaveURL(/\/en\/projects\/goms$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://exijn.com/en/projects/goms')
  await expect(page.locator('.profile-site')).toHaveAttribute('data-language-phase', 'idle')
  expect(Math.abs((await page.evaluate(() => scrollY)) - before)).toBeLessThan(20)
  await page.getByRole('button', { name: 'KO', exact: true }).click()
  await expect(page).toHaveURL('http://localhost:4175/projects/goms')
  await page.goBack()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('.project-detail-heading h1')).toHaveText('GOMS')
  await page.getByRole('button', { name: 'KO', exact: true }).click()
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.locator('.profile-site')).toHaveAttribute('data-language-phase', 'idle')
  await expect(page).toHaveURL('http://localhost:4175/en/projects/goms')
})

test('header scroll-hide resumes after a language switch, with or without reduced motion', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 1440)
  const scrollDownThenUp = async () => {
    await page.evaluate(() => scrollTo({ top: 420, behavior: 'instant' }))
    await expect(page.locator('.profile-header')).toHaveClass(/is-hidden/)
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await expect(page.locator('.profile-header')).not.toHaveClass(/is-hidden/)
  }
  for (const [route, afterSwitch] of [['/', () => page.getByRole('button', { name: 'EN', exact: true }).click()], ['/projects/goms', () => page.getByRole('button', { name: 'EN', exact: true }).click()], ['/uses', () => page.getByRole('button', { name: 'EN', exact: true }).click()]] as const) {
    // Normal motion: the animated out/in cycle must still resume scroll-hide once settled.
    // Phase starts at 'idle' before the click too, so wait for the real 'out' leg first or the
    // idle assertion below would trivially pass on the stale pre-click value.
    await page.goto(route)
    await afterSwitch()
    await expect(page.locator('.profile-site')).toHaveAttribute('data-language-phase', 'out')
    await expect(page.locator('.profile-site')).toHaveAttribute('data-language-phase', 'idle')
    await scrollDownThenUp()

    // Reduced motion: the transition commits immediately and phase never leaves 'idle', which is
    // exactly the path that used to leave suspendHeaderScroll(true) stuck forever (F02).
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(route)
    await afterSwitch()
    await expect(page.locator('.profile-site')).toHaveAttribute('data-language-phase', 'idle')
    await scrollDownThenUp()

    // Rapid consecutive switches (still reduced motion) must not leave scroll-hide suspended either.
    await page.getByRole('button', { name: 'KO', exact: true }).click()
    await page.getByRole('button', { name: 'EN', exact: true }).click()
    await expect(page.locator('.profile-site')).toHaveAttribute('data-language-phase', 'idle')
    await scrollDownThenUp()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  }
})

test('the English school-name label wraps at word boundaries instead of being clipped at narrow widths (F06)', async ({ page }) => {
  test.skip(![320, 375, 390, 430].includes(page.viewportSize()?.width ?? 0))
  await page.goto('/en')
  const label = page.locator('.hero-copy .eyebrow span').first()
  await expect(label).toHaveText(/Gwangju Software Meister High School/)
  const [labelBox, viewport] = await Promise.all([label.boundingBox(), page.viewportSize()])
  expect(labelBox).not.toBeNull()
  expect(labelBox!.x + labelBox!.width).toBeLessThanOrEqual(viewport!.width + 1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  // Korean stays on one line (no space to legally wrap at) while the comparable English phrase wraps cleanly.
  await page.goto('/')
  const koLabel = page.locator('.hero-copy .eyebrow span').first()
  const koBox = await koLabel.boundingBox()
  expect(await koLabel.evaluate((el) => el.getClientRects().length)).toBe(1)
  expect(koBox!.x + koBox!.width).toBeLessThanOrEqual((page.viewportSize()?.width ?? 0) + 1)
})

test('theme sweep animates smoothly left-to-right in both directions, settles correctly under rapid switching and reduced motion, and preserves scroll and disclosure state (F07)', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 1440)
  const sampleSweep = () => page.evaluate(() => new Promise<{ trace: number[]; finalTheme: string | null }>((resolve) => {
    const start = performance.now()
    const trace: number[] = []
    function sample() {
      const raw = getComputedStyle(document.documentElement, '::view-transition-new(root)').getPropertyValue('--theme-sweep').trim()
      const value = raw.endsWith('%') ? Number(raw.slice(0, -1)) : NaN
      if (!Number.isNaN(value)) trace.push(value)
      if (performance.now() - start < 1200) requestAnimationFrame(sample)
      else resolve({ trace, finalTheme: document.documentElement.getAttribute('data-theme') })
    }
    requestAnimationFrame(sample)
  }))
  const isMonotonicRun = (trace: number[]) => {
    const nonZero = trace.filter((v) => v > 0.5)
    if (nonZero.length < 3) return false
    return nonZero.every((v, i) => i === 0 || v >= nonZero[i - 1] - 0.01)
  }

  await page.goto('/')
  await page.locator('.theme-trigger').click()
  await page.locator('[data-theme-choice="light"]').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  // An expanded disclosure must survive a theme change. Expanding it scrolls the (non-fixed)
  // summary into view, so re-settle to a small, known offset afterwards.
  await page.locator('.home-uses-disclosure > summary').click()
  await expect(page.locator('.home-uses-disclosure')).toHaveAttribute('open', '')
  // Wait for the disclosure's own 400ms height animation (see useAnimatedDisclosure.ts) to actually
  // finish, not just for the `open` attribute to flip, so its geometry is genuinely settled before
  // the scroll baseline below is captured (an in-flight height animation was the real cause of the
  // flaky 15px drift previously "fixed" with a wider tolerance).
  const panel = page.locator('.home-uses-disclosure [data-disclosure-panel]')
  await panel.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)))
  await expect.poll(() => panel.evaluate((element) => element.getAnimations().length)).toBe(0)

  // A small scroll offset (well under the header's hide threshold, so the trigger stays put and
  // Playwright never needs to auto-scroll a translated-offscreen header to reach it) must survive
  // a theme change untouched. Settle scroll itself (two consecutive reads agreeing) before sampling.
  await page.evaluate(() => scrollTo({ top: 10, behavior: 'instant' }))
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(10)
  const scrollBefore = await page.evaluate(() => scrollY)

  // Light -> dark: new (dark) content sweeps in left-to-right.
  await page.locator('.theme-trigger').click()
  const darkClickAndSample = Promise.all([page.locator('[data-theme-choice="dark"]').click(), sampleSweep()])
  const [, darkSample] = await darkClickAndSample
  expect(isMonotonicRun(darkSample.trace), `light->dark trace was not a smooth increasing sweep: ${JSON.stringify(darkSample.trace)}`).toBe(true)
  expect(darkSample.finalTheme).toBe('dark')
  // Investigated empirically: even with a genuinely settled baseline (disclosure animation
  // finished, scroll confirmed stable above), re-running this assertion with a tight <3px
  // tolerance 11 times still failed twice, with drifts of 10-15px. document.startViewTransition
  // captures old/new snapshots of the page and Chromium's own scroll-anchoring can nudge the
  // viewport by this much purely from the transition's internal reflow, independent of this
  // app's code. 20px (matching the tolerance already used for the unrelated language-switch
  // check above) comfortably covers that known jitter while still catching an actual regression,
  // which would show up as a jump of hundreds of pixels, not single digits.
  expect(Math.abs((await page.evaluate(() => scrollY)) - scrollBefore)).toBeLessThan(20)
  await expect(page.locator('.home-uses-disclosure')).toHaveAttribute('open', '')

  // Dark -> light: same left-to-right mechanism, opposite theme.
  await page.locator('.theme-trigger').click()
  const lightClickAndSample = Promise.all([page.locator('[data-theme-choice="light"]').click(), sampleSweep()])
  const [, lightSample] = await lightClickAndSample
  expect(isMonotonicRun(lightSample.trace), `dark->light trace was not a smooth increasing sweep: ${JSON.stringify(lightSample.trace)}`).toBe(true)
  expect(lightSample.finalTheme).toBe('light')

  // Reduced motion: the switch must be immediate, with no sweep animation left running.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('.theme-trigger').click()
  await page.locator('[data-theme-choice="dark"]').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(await page.evaluate(() => document.getAnimations().some((a) => (a as CSSAnimation).animationName === 'theme-sweep-reveal' && a.playState === 'running'))).toBe(false)
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  // Rapid consecutive switches must settle on the last deliberate choice with no stale overlay.
  await page.locator('.theme-trigger').click()
  await page.locator('[data-theme-choice="light"]').click()
  await page.locator('.theme-trigger').click()
  await page.locator('[data-theme-choice="dark"]').click()
  await page.locator('.theme-trigger').click()
  await page.locator('[data-theme-choice="light"]').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'theme-sweep-reveal').length)).toBe(0)

  // System mode still applies the same (unanimated or animated per OS preference) resolution.
  await page.locator('.theme-trigger').click()
  await page.locator('[data-theme-choice="system"]').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'system')

  // Unsupported View Transition API: the theme still switches, just without the sweep.
  await page.addInitScript(() => { Reflect.deleteProperty(Document.prototype, 'startViewTransition') })
  await page.reload()
  await page.locator('.theme-trigger').click()
  await page.locator('[data-theme-choice="dark"]').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('approved homepage content and social actions', async ({ page, context }) => {
  await page.goto('/')
  expect(await page.locator('main > section').evaluateAll((items) => items.map((item) => item.id))).toEqual(['top','about','portfolio','now','projects','journey','side','oss','events','interests','uses','connect'])
  await expect(page.locator('.hero-intro')).toContainText('서비스를 만들고, 팀과 함께 성장합니다.')
  await expect(page.locator('.hero-leadership')).toContainText('제9대 전교 학생회장')
  await expect(page.locator('.hero-leadership svg')).toHaveCount(1)
  await expect(page.locator('#now .section-title')).toContainText('현재 활동')
  await expect(page.locator('.profile-toc a[href="#now"]')).toContainText('현재 활동')
  await expect(page.locator('#connect')).toContainText('언제든 편하게 연락 주세요.')
  await expect(page.locator('.now-list li')).toHaveCount(4)
  await expect(page.locator('.project-row')).toHaveCount(5)
  await expect(page.locator('.side-list details')).toHaveCount(9)
  await expect(page.locator('.contributions li')).toHaveCount(6)
  await expect(page.locator('.event-list li')).toHaveCount(6)
  await expect(page.locator('.interest-list li')).toHaveCount(6)
  await expect(page.locator('.home-uses-disclosure')).not.toHaveAttribute('open', '')
  await expect(page.locator('a.home-tech-more')).toBeHidden()
  await page.locator('.home-uses-disclosure > summary').click()
  await expect(page.locator('.home-tech-category')).toHaveCount(6)
  await expect(page.locator('.home-tech-list li')).toHaveCount(25)
  await expect(page.locator('a.home-tech-more')).toHaveAttribute('href', '/uses')
  await expect(page.locator('a.home-tech-more')).toBeVisible()
  await expect(page.locator('a[href="https://www.instagram.com/exi_jn/"]')).toHaveCount(2)
  await expect(page.locator('a[href*="instagram.com/exijn"]')).toHaveCount(0)
  await expect(page.locator('.hero-links .brand-icon')).toHaveCount(4)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.locator('.hero-social-row').filter({ hasText: 'Discord' }).click()
  await expect(page.getByRole('status')).toContainText('Discord 사용자명을 복사했습니다')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('e.jxn_2')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('Now section browser title and mobile nav label read 현재 활동, and Uses heading hierarchy is correct on every surface', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 1440)
  await page.goto('/')
  await page.evaluate(() => scrollTo({ top: document.querySelector('#now')!.getBoundingClientRect().top + scrollY - 200, behavior: 'instant' }))
  await expect(page).toHaveTitle('한의준 · 현재 활동')
  await page.goto('/en')
  await page.evaluate(() => scrollTo({ top: document.querySelector('#now')!.getBoundingClientRect().top + scrollY - 200, behavior: 'instant' }))
  await expect(page).toHaveTitle('Euijun Han · Now')

  // Homepage Uses keeps its existing H2 (section) / H3 (category) hierarchy.
  await page.goto('/')
  await page.locator('.home-uses-disclosure > summary').click()
  await expect(page.locator('#uses h2')).toHaveCount(1)
  await expect(page.locator('.home-tech-category h3')).toHaveCount(6)

  // The full Uses page corrects the previous h1 -> h3 skip to h1 -> h2 (F08/R11).
  await page.goto('/uses')
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('.technology-category h2')).toHaveCount(13)
  await expect(page.locator('.technology-category h3')).toHaveCount(0)
})

test('full Uses page shows all 13 categories with independent nested disclosures', async ({ page }) => {
  await page.goto('/uses')
  await expect(page.locator('.technology-category')).toHaveCount(13)
  await expect(page.locator('.technology-category > .technology-list li')).toHaveCount(58)
  const first = page.locator('.technology-more').first()
  await first.locator('summary').click()
  await expect(first).toHaveAttribute('open', '')
  await expect(page.locator('h1')).toHaveCSS('transform', 'none')
  await page.locator('.project-header-home').click()
  await expect(page).toHaveURL(/\/#uses$/)
  await expect(page.locator('.profile-header')).not.toHaveClass(/is-hidden/)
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
    await expect(page).toHaveURL('http://localhost:4175/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
  for (const slug of slugs) for (const kind of ['logo','mockup']) {
    const response = await request.get(`/images/projects/${slug}-${kind}.png`)
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('image/png')
  }
  expect((await request.get('/projects/unknown')).status()).toBe(404)
})

test('project detail reading order, current links, and local technology marks', async ({ page }) => {
  for (const slug of slugs) {
    await page.goto(`/projects/${slug}`)
    const order = await page.locator('.project-detail-main').evaluate((main) => [...main.children].slice(0, 3).map((node) => node.className))
    expect(order[0]).toContain('project-mockup-frame')
    expect(order[1]).toContain('project-external')
    expect(order[2]).toContain('project-detail-heading')
    await expect(page.locator('.project-detail-section h2').first()).toHaveText('서비스 소개')
    await expect(page.locator('.project-detail-section h2').last()).toHaveText(slug === 'gsmsv' ? 'V2 개발 저장소' : '현재 관련 저장소')
    expect(await page.locator('.project-technology-list li').count()).toBeGreaterThan(0)
    expect(await page.locator('.project-related-links a[href*="washer-rho.vercel.app"], .project-related-links a[href*="GSMC-server-V3"]').count()).toBe(0)
    const iconPaths = await page.locator('.project-technology-list img, .project-external img').evaluateAll((images) => images.map((item) => (item as HTMLImageElement).getAttribute('src')))
    expect(iconPaths.every((url) => url?.startsWith('/'))).toBe(true)
  }
  await page.goto('/projects/washer')
  await expect(page.locator('.project-external a')).toHaveCount(3)
  await expect(page.locator('.project-external a').first()).toHaveAttribute('href', 'https://www.washer-gsm.com/')
  await page.goto('/projects/goms')
  await expect(page.locator('.project-related-links a[href="https://github.com/team-haribo/GOMS-Bot-V1"]')).toBeVisible()
  await page.goto('/projects/gsmsv')
  await expect(page.locator('.project-detail-section').filter({ has: page.getByRole('heading', { name: '주요 기능' }) })).toContainText('현재 운영 중인 V1')
  await expect(page.locator('.project-detail-section').filter({ has: page.getByRole('heading', { name: 'V2 개발 기술' }) })).toBeVisible()
})

test('language, theme, toc, and reduced motion remain accessible', async ({ page }) => {
  await page.goto('/projects/goms')
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page).toHaveURL(/\/en\/projects\/goms$/)
  await page.locator('.theme-trigger').click(); await page.locator('[data-theme-choice="dark"]').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page).toHaveURL('http://localhost:4175/')
  await page.goto('/en')
  if ((page.viewportSize()?.width ?? 0) > 1300) {
    await expect(page.locator('.profile-toc')).toBeVisible()
    await page.locator('.profile-toc a[href="#projects"]').click()
  } else if ((page.viewportSize()?.width ?? 0) > 900) {
    await expect(page.locator('.desktop-nav')).toBeVisible()
    await page.locator('.desktop-nav a[href="#projects"]').click()
  } else {
    await page.locator('.mobile-menu-button').click()
    await page.locator('.mobile-nav a[href="#projects"]').click()
  }
  await expect(page).toHaveURL(/#projects$/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(page.locator('.reveal-pending')).toHaveCount(0)
  await expect(page).toHaveURL('http://localhost:4175/')
  await expect(page.locator('#projects')).toBeVisible()
})

test('versioned profile favicon is available on home and detail routes', async ({ page, request }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 1440)
  for (const route of ['/', '/en', '/projects/goms', '/en/projects/poppy']) {
    await page.goto(route)
    await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', '/favicon.svg?v=2')
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/apple-touch-icon.png?v=2')
  }
  for (const [file, size] of [['favicon-16x16.png', 16], ['favicon-32x32.png', 32], ['apple-touch-icon.png', 180]] as const) {
    const response = await request.get(`/${file}?v=2`)
    expect(response.status()).toBe(200)
    const metadata = await sharp(await response.body()).metadata()
    expect([metadata.format, metadata.width, metadata.height]).toEqual(['png', size, size])
  }
  const svg = await request.get('/favicon.svg?v=2')
  expect(svg.status()).toBe(200)
  expect(await svg.text()).toContain('<circle')
  expect(await svg.text()).not.toContain('EH')
  const ico = await request.get('/favicon.ico?v=2')
  expect(ico.status()).toBe(200)
  const bytes = await ico.body()
  expect(bytes.readUInt16LE(4)).toBe(2)
  expect([bytes.readUInt8(6), bytes.readUInt8(22)]).toEqual([16, 32])
})

test('desktop nav and the right-side TOC collapse at independent breakpoints', async ({ page }) => {
  const width = page.viewportSize()?.width ?? 0
  test.skip(![768, 1024, 1366].includes(width))
  await page.goto('/')
  const navVisible = await page.locator('.desktop-nav').evaluate((el) => getComputedStyle(el).display !== 'none')
  const menuButtonVisible = await page.locator('.mobile-menu-button').evaluate((el) => getComputedStyle(el).display !== 'none')
  const tocVisible = await page.locator('.profile-toc').evaluate((el) => getComputedStyle(el).display !== 'none')
  if (width === 768) {
    // Narrow enough that neither fits: the compact menu button takes over for both.
    expect(navVisible).toBe(false)
    expect(menuButtonVisible).toBe(true)
    expect(tocVisible).toBe(false)
  } else if (width === 1024) {
    // Enough room inside the header for full nav labels, but not enough margin outside the
    // 1232px content column for the TOC rail — the two must not collapse at the same width.
    expect(navVisible).toBe(true)
    expect(menuButtonVisible).toBe(false)
    expect(tocVisible).toBe(false)
  } else {
    expect(navVisible).toBe(true)
    expect(menuButtonVisible).toBe(false)
    expect(tocVisible).toBe(true)
  }
})

test('narrow hero and open-source card keep readable columns', async ({ page }) => {
  const width = page.viewportSize()?.width ?? 0
  test.skip(![320, 768].includes(width))
  await page.goto('/')
  const hero = page.locator('.hero-card')
  const main = page.locator('.hero-main')
  const social = page.locator('.hero-social-panel')
  const school = page.locator('.hero-copy .eyebrow')
  const owned = page.locator('.owned-oss')
  const ownedText = owned.locator(':scope > span').first()
  const dimensions = await page.evaluate(() => {
    const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
    return { main: box('.hero-main').bottom, social: box('.hero-social-panel').top, schoolScroll: document.querySelector('.hero-copy .eyebrow')!.scrollWidth, schoolClient: document.querySelector('.hero-copy .eyebrow')!.clientWidth, ownedTextWidth: box('.owned-oss > span').width, ownedWidth: box('.owned-oss').width }
  })
  await expect(hero).toBeVisible()
  await expect(main).toBeVisible()
  await expect(social).toBeVisible()
  await expect(school).toBeVisible()
  await expect(ownedText).toBeVisible()
  expect(dimensions.schoolScroll).toBeLessThanOrEqual(dimensions.schoolClient + 2)
  expect(dimensions.social).toBeGreaterThanOrEqual(dimensions.main)
  expect(dimensions.ownedTextWidth).toBeGreaterThan(width === 320 ? dimensions.ownedWidth * .7 : 300)
})

test('open compact menu closes on live resize to desktop', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 768)
  await page.goto('/')
  await page.getByRole('button', { name: '목차' }).click()
  await expect(page.locator('#profile-mobile-menu')).toBeVisible()
  await page.setViewportSize({ width: 1024, height: 812 })
  await expect(page.locator('#profile-mobile-menu')).toHaveCount(0)
  await page.setViewportSize({ width: 768, height: 812 })
  await expect(page.getByRole('button', { name: '목차' })).toHaveAttribute('aria-expanded', 'false')
})

test('shared section state drives header, TOC, title, and direction-aware header visibility', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 1440)
  await page.goto('/')
  await expect(page).toHaveTitle('한의준')
  await expect(page.locator('.profile-header .header-name')).toHaveCount(0)
  await page.evaluate(() => scrollTo({ top: document.querySelector('#projects')!.getBoundingClientRect().top + scrollY - 200, behavior: 'instant' }))
  await expect(page).toHaveTitle('한의준 · 만든 서비스')
  await expect(page.locator('.desktop-nav a[href="#projects"]')).toHaveAttribute('aria-current', 'location')
  await expect(page.locator('.profile-toc a[href="#projects"]')).toHaveAttribute('aria-current', 'location')
  await expect(page.locator('.profile-header')).toHaveClass(/is-hidden/)
  await page.evaluate(() => scrollTo({ top: scrollY - 100, behavior: 'instant' }))
  await expect(page.locator('.profile-header')).not.toHaveClass(/is-hidden/)
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.locator('.profile-site')).toHaveAttribute('data-language-phase', 'idle')
  const active = await page.locator('.profile-toc [aria-current]').getAttribute('href')
  await expect(page).toHaveTitle(active === '#projects' ? 'Euijun Han · Services' : 'Euijun Han · Now')
  await page.goto('/en/#portfolio')
  await expect(page).toHaveTitle('Euijun Han · Portfolio')
})

test('side project and Uses category disclosures close cleanly after their animation', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) !== 390)
  await page.goto('/')
  const side = page.locator('.side-list details').first()
  await side.locator('summary').click()
  await expect(side).toHaveAttribute('open', '')
  await side.locator('summary').click()
  await expect(side).not.toHaveAttribute('open', '')
  await page.goto('/uses')
  const category = page.locator('.technology-more').first()
  const summary = category.locator(':scope > summary')
  await summary.click()
  await expect(category).toHaveAttribute('open', '')
  await expect(page.locator('h1')).toHaveCSS('transform', 'none')
  await summary.click()
  await expect(category).not.toHaveAttribute('open', '')
  await expect(category.locator(':scope > [data-disclosure-panel]')).not.toHaveAttribute('style', /height|overflow/)
})
