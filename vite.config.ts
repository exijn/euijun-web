import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { contentSchema, publicContent } from './shared/content.ts'
import { renderMetadata } from './shared/metadata.ts'

const siteContent = contentSchema.parse(JSON.parse(readFileSync('content/site.json', 'utf8')))
if (!existsSync('public/portfolio/portfolio.pdf')) throw new Error('Missing default portfolio PDF')
const detailProjects = siteContent.projects.filter((item) => item.published && item.detailEnabled && item.slug)
const inputs: Record<string, string> = { main: resolve('index.html'), en: resolve('en/index.html') }
for (const project of detailProjects) for (const language of ['ko', 'en']) {
  const path = resolve(language === 'en' ? `en/projects/${project.slug}/index.html` : `projects/${project.slug}/index.html`)
  mkdirSync(dirname(path), { recursive: true })
  copyFileSync(resolve(language === 'en' ? 'en/index.html' : 'index.html'), path)
  inputs[`${language}-${project.slug}`] = path
}
for (const language of ['ko', 'en']) {
  const path = resolve(language === 'en' ? 'en/uses/index.html' : 'uses/index.html')
  mkdirSync(dirname(path), { recursive: true })
  copyFileSync(resolve(language === 'en' ? 'en/index.html' : 'index.html'), path)
  inputs[`${language}-uses`] = path
}

export default defineConfig({ build: { rollupOptions: { input: inputs } }, plugins: [react(), {
  name: 'site-content',
  resolveId(id) { if (id === 'virtual:site-content') return '\0site-content' },
  load(id) {
    if (id !== '\0site-content') return
    this.addWatchFile(resolve('content/site.json'))
    const content = contentSchema.parse(JSON.parse(readFileSync('content/site.json', 'utf8')))
    for (const project of content.projects.filter((item) => item.published)) {
      for (const image of [project.image, project.logo, project.mockup]) if (image && !existsSync('public' + image)) throw new Error(`Missing project image: ${image}`)
    }
    return `export default JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('${Buffer.from(JSON.stringify(publicContent(content))).toString('base64')}'), c => c.charCodeAt(0))))`
  },
  transformIndexHtml(html, context) {
    const { profile } = siteContent
    const slug = context.path.match(/\/projects\/([a-z0-9-]+)/)?.[1]
    const project = slug && detailProjects.find((item) => item.slug === slug)
    const page = /\/uses\/?(?:index\.html)?$/.test(context.path) ? 'uses' as const : undefined
    const rendered = renderMetadata(html, profile, context.path.startsWith('/en') ? 'en' : 'ko', project || undefined, page)
    // The homepage portrait is its mobile LCP image; preload only on the two homepage entries.
    return !project && !page && profile.photo.image?.startsWith('/')
      ? rendered.replace('</head>', `    <link rel="preload" as="image" href="${encodeURI(profile.photo.image)}" fetchpriority="high" />\n  </head>`)
      : rendered
  },
  generateBundle() {
    const { profile } = contentSchema.parse(JSON.parse(readFileSync('content/site.json', 'utf8')))
    const origin = new URL(profile.website).origin
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n` })
    const paths = ['/', '/en', '/uses', '/en/uses', ...detailProjects.flatMap((item) => [`/projects/${item.slug}`, `/en/projects/${item.slug}`])]
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<url><loc>${origin}${path}</loc></url>`).join('')}</urlset>` })
  },
}] })
