// Generate share images from public profile content and the real portrait.
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const content = JSON.parse(readFileSync('content/site.json', 'utf8'))
const { profile } = content
const portrait = `data:image/webp;base64,${readFileSync('public' + profile.photo.image).toString('base64')}`
const regular = `data:font/woff2;base64,${readFileSync('public/fonts/pretendard/Pretendard-Regular.subset.woff2').toString('base64')}`
const bold = `data:font/woff2;base64,${readFileSync('public/fonts/pretendard/Pretendard-Bold.subset.woff2').toString('base64')}`
const escape = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const browser = await chromium.launch()
for (const language of ['ko', 'en']) {
  const english = language === 'en'
  const name = english ? profile.englishName : profile.name
  const other = english ? profile.name : profile.englishName
  const school = english ? profile.schoolEn || profile.school : profile.school
  const role = english ? profile.roleEn || profile.role : profile.role
  const introduction = english ? profile.taglineEn || profile.tagline : profile.tagline
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.setContent(`<!doctype html><html lang="${language}"><head><meta charset="utf-8"><style>
    @font-face { font-family: Pretendard; src: url('${regular}') format('woff2'); font-weight: 400; }
    @font-face { font-family: Pretendard; src: url('${bold}') format('woff2'); font-weight: 700; }
    * { box-sizing: border-box; } body { margin: 0; width: 1200px; height: 630px; background: #f3f4f6; color: #282c36; font-family: Pretendard, sans-serif; }
    .card { position: absolute; inset: 42px 50px; border: 1px solid #bfc6d4; border-radius: 12px; background: #dce2f0; display: grid; grid-template-columns: 210px 1fr; gap: 52px; align-items: center; padding: 55px 60px 90px; }
    img { display: block; width: 210px; height: 280px; object-fit: cover; border-radius: 3px; }
    .school { margin: 0 0 13px; color: #53586a; font-size: 17px; font-weight: 700; }
    h1 { margin: 0; font-size: ${english ? 78 : 84}px; line-height: 1.12; letter-spacing: -.055em; font-weight: 700; }
    .other { margin: 2px 0 17px; color: #53586a; font-size: 22px; font-weight: 700; }
    .role { margin: 0 0 16px; font-size: 20px; font-weight: 700; }
    .intro { margin: 0; font-size: 25px; line-height: 1.4; }
    .footer { position: absolute; left: 60px; right: 60px; bottom: 36px; border-top: 1px solid #bfc6d4; padding-top: 18px; color: #53586a; font-size: 18px; font-weight: 700; }
  </style></head><body><div class="card"><img src="${portrait}" alt=""><div><p class="school">${escape(school)}</p><h1>${escape(name)}</h1><p class="other">${escape(other)}</p><p class="role">${escape(role)}</p><p class="intro">${escape(introduction)}</p></div><div class="footer">${escape(profile.domain)}</div></div></body></html>`, { waitUntil: 'load' })
  await page.evaluate(() => globalThis.document.fonts.ready)
  await page.screenshot({ path: `public/images/og${english ? '-en' : ''}.png` })
  await page.close()
}

// Lightweight per-project previews: brand card with the real logo and name only — never a
// screenshot, so GSMSV (no public mockup yet) gets the same honest treatment as the rest.
const projectStyle = `
  @font-face { font-family: Pretendard; src: url('${regular}') format('woff2'); font-weight: 400; }
  @font-face { font-family: Pretendard; src: url('${bold}') format('woff2'); font-weight: 700; }
  * { box-sizing: border-box; } body { margin: 0; width: 1200px; height: 630px; background: #f3f4f6; color: #282c36; font-family: Pretendard, sans-serif; }
  .card { position: absolute; inset: 42px 50px; border: 1px solid #bfc6d4; border-radius: 12px; background: #dce2f0; display: grid; grid-template-columns: 200px 1fr; gap: 52px; align-items: center; padding: 60px; }
  img { display: block; width: 200px; height: 200px; object-fit: contain; border-radius: 8px; background: #f7f7f8; }
  .eyebrow { margin: 0 0 13px; color: #53586a; font-size: 20px; font-weight: 700; }
  h1 { margin: 0; font-size: 80px; line-height: 1.1; letter-spacing: -.045em; font-weight: 700; }
  .tagline { margin: 20px 0 0; font-size: 26px; line-height: 1.45; max-width: 760px; }
  .footer { position: absolute; left: 60px; right: 60px; bottom: 36px; border-top: 1px solid #bfc6d4; padding-top: 18px; color: #53586a; font-size: 18px; font-weight: 700; }
`
for (const project of content.projects.filter((item) => item.detailEnabled && item.slug)) {
  for (const language of ['ko', 'en']) {
    const english = language === 'en'
    const status = english ? project.statusEn || project.status : project.status
    const headline = english ? project.headlineEn || project.headline : project.headline
    const logoPath = project.logo || `/images/projects/${project.slug}-logo.png`
    const logo = `data:image/png;base64,${readFileSync('public' + logoPath).toString('base64')}`
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
    await page.setContent(`<!doctype html><html lang="${language}"><head><meta charset="utf-8"><style>${projectStyle}</style></head><body><div class="card"><img src="${logo}" alt=""><div>${status ? `<p class="eyebrow">${escape(status)}</p>` : ''}<h1>${escape(project.name)}</h1><p class="tagline">${escape(headline)}</p></div><div class="footer">${escape(profile.domain)}</div></div></body></html>`, { waitUntil: 'load' })
    await page.evaluate(() => globalThis.document.fonts.ready)
    await page.screenshot({ path: `public/images/og-${project.slug}${english ? '-en' : ''}.png` })
    await page.close()
  }
}

// Full technology page preview: same card style as the homepage, heading swapped for the page title.
for (const language of ['ko', 'en']) {
  const english = language === 'en'
  const name = english ? profile.englishName : profile.name
  const school = english ? profile.schoolEn || profile.school : profile.school
  const heading = english ? 'Technologies & Tools' : '기술 및 개발 환경'
  const subheading = english ? `All technologies and tools ${name} uses, grouped by category.` : `${name}이(가) 분류별로 정리한 전체 기술과 개발 도구입니다.`
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.setContent(`<!doctype html><html lang="${language}"><head><meta charset="utf-8"><style>
    @font-face { font-family: Pretendard; src: url('${regular}') format('woff2'); font-weight: 400; }
    @font-face { font-family: Pretendard; src: url('${bold}') format('woff2'); font-weight: 700; }
    * { box-sizing: border-box; } body { margin: 0; width: 1200px; height: 630px; background: #f3f4f6; color: #282c36; font-family: Pretendard, sans-serif; }
    .card { position: absolute; inset: 42px 50px; border: 1px solid #bfc6d4; border-radius: 12px; background: #dce2f0; display: grid; grid-template-columns: 210px 1fr; gap: 52px; align-items: center; padding: 55px 60px 90px; }
    img { display: block; width: 210px; height: 280px; object-fit: cover; border-radius: 3px; }
    .school { margin: 0 0 13px; color: #53586a; font-size: 17px; font-weight: 700; }
    h1 { margin: 0; font-size: ${english ? 64 : 70}px; line-height: 1.16; letter-spacing: -.045em; font-weight: 700; }
    .intro { margin: 20px 0 0; font-size: 24px; line-height: 1.45; }
    .footer { position: absolute; left: 60px; right: 60px; bottom: 36px; border-top: 1px solid #bfc6d4; padding-top: 18px; color: #53586a; font-size: 18px; font-weight: 700; }
  </style></head><body><div class="card"><img src="${portrait}" alt=""><div><p class="school">${escape(school)}</p><h1>${escape(heading)}</h1><p class="intro">${escape(subheading)}</p></div><div class="footer">${escape(profile.domain)}/${english ? 'en/' : ''}uses</div></div></body></html>`, { waitUntil: 'load' })
  await page.evaluate(() => globalThis.document.fonts.ready)
  await page.screenshot({ path: `public/images/og-uses${english ? '-en' : ''}.png` })
  await page.close()
}

await browser.close()
