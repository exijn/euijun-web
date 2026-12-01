import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { contentSchema, defaultPortfolioPath, portfolioDocumentUrl, portfolioStatus, publicContent } from '../../shared/content.ts'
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
