import type { SiteContent } from '../shared/content'

const escapeVCard = (value: string) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

export function createVCard(profile: SiteContent['profile']) {
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escapeVCard(profile.name)}`, `N:${escapeVCard(profile.name)};;;;`, `URL:${profile.website}`]
  if (profile.email) lines.push(`EMAIL;TYPE=INTERNET:${profile.email}`)
  for (const link of profile.links ?? []) {
    if (link.published && ['github', 'linkedin'].includes(link.platform)) lines.push(`X-SOCIALPROFILE;TYPE=${link.platform}:${link.url}`)
  }
  return lines.concat('END:VCARD').join('\r\n') + '\r\n'
}

export function saveVCard(profile: SiteContent['profile']) {
  const url = URL.createObjectURL(new Blob(['\ufeff', createVCard(profile)], { type: 'text/vcard;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'Euijun-Han.vcf'
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function copyText(value: string) {
  await navigator.clipboard.writeText(value)
}

export async function shareProfile(title: string, url: string, copy = copyText) {
  if (navigator.share) {
    try { await navigator.share({ title, url }); return 'shared' as const }
    catch (error) { if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled' as const }
  }
  await copy(url)
  return 'copied' as const
}
