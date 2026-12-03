import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { contentSchema, defaultPortfolioPath, localizedDate, portfolioDocumentUrl, portfolioStatus, publicContent } from '../../shared/content.ts'
import { fixtureContent } from '../fixtures/content.ts'

test('the fixed portfolio asset is a real PDF and the publication state is explicit', () => {
  const pdf = readFileSync('public' + defaultPortfolioPath)
  assert.ok(pdf.subarray(0, 5).toString() === '%PDF-')
  assert.ok(pdf.includes(Buffer.from('%%EOF')))

  const old = contentSchema.parse(fixtureContent)
  assert.equal(portfolioStatus(old.profile.portfolio), 'preparing')
  assert.equal(portfolioDocumentUrl(old.profile.portfolio), '')

  const preparing = structuredClone(old)
  preparing.profile.portfolio.status = 'preparing'
  assert.equal(portfolioDocumentUrl(preparing.profile.portfolio), '')
  const published = structuredClone(preparing)
  published.profile.portfolio.status = 'published'
  assert.equal(portfolioDocumentUrl(published.profile.portfolio), defaultPortfolioPath)
  published.profile.portfolio.url = 'https://example.public.blob.vercel-storage.com/portfolio/actual.pdf'
  published.profile.portfolio.label = 'Actual PDF'
  assert.equal(portfolioDocumentUrl(published.profile.portfolio), published.profile.portfolio.url)
  published.profile.portfolio.status = 'hidden'
  assert.equal(portfolioDocumentUrl(published.profile.portfolio), '')
  assert.equal(publicContent(published).profile.portfolio.url, '')
})
test('the real portfolio is published with the actual December 3, 2026 PDF and matching metadata', () => {
  const content = contentSchema.parse(JSON.parse(readFileSync('content/site.json', 'utf8')))
  const { portfolio } = content.profile
  assert.equal(portfolioStatus(portfolio), 'published')
  assert.equal(portfolioDocumentUrl(portfolio), defaultPortfolioPath)
  assert.equal(portfolio.updatedAt, '2026-12-03')
  const bytes = readFileSync('public' + defaultPortfolioPath)
  // Pinned to the hash of the owner-supplied 한의준_Backend_Portfolio_2026_1203.pdf, backed up at
  // C:\Users\user\euijun-web-qa\portfolio-backup\. If this fails, the published file no longer
  // matches the supplied document byte-for-byte.
  assert.equal(createHash('sha256').update(bytes).digest('hex'), 'ba5c995908a1302e7029c288fe0ebf2862f109d418623c22b9c7ef054ba0970a')
  assert.equal(portfolio.fileSize, '11.3MB')
  assert.equal(portfolio.pageCount, 11)
  assert.equal(localizedDate('2026-12-03', 'ko'), '2026.12.03')
  assert.equal(localizedDate('2026-12-03', 'en'), 'December 3, 2026')
})
