import type { SiteContent } from '../../shared/content'
import { useAnimatedDisclosure } from '../motion/useAnimatedDisclosure'
import { Icon, type IconName } from './Icon'
import technologyIcons from '../../content/technology-icons.json' with { type: 'json' }

type Language = 'ko' | 'en'
function localized(ko: string, en: string | undefined, language: Language) { return language === 'en' && en ? en : ko }

export type TechnologyGroup = NonNullable<SiteContent['uses']>[number]
export type TechnologyEntry = TechnologyGroup['items'][number]

const projectIconByName = new Map<string, string>()
for (const [key, item] of Object.entries(technologyIcons)) {
  for (const name of Object.keys(item.usedBy ?? {})) projectIconByName.set(name, key)
}

export function ProjectTechnologyList({ names }: { names: string[] }) {
  return <ul className="project-technology-list">{names.map((name) => <li key={name}>
    <TechnologyMark entry={{ id: name, name, icon: projectIconByName.get(name) ?? 'semantic:code', featured: false, published: true }} />
    <span>{name}</span>
  </li>)}</ul>
}

export function TechnologyMark({ entry }: { entry: TechnologyEntry }) {
  const key = typeof entry === 'string' ? 'semantic:code' : entry.icon
  const item = technologyIcons[key as keyof typeof technologyIcons]
  if (item?.type === 'asset' && 'path' in item) return <img className="technology-logo" src={item.path} alt="" aria-hidden="true" width="18" height="18" loading="lazy" />
  const icon = item?.type === 'semantic' && 'icon' in item ? item.icon as IconName : 'code'
  return <Icon name={icon} className="technology-logo technology-fallback" />
}

export function TechnologyList({ items }: { items: TechnologyEntry[] }) {
  return <ul className="technology-list">{items.map((entry) => <li key={typeof entry === 'string' ? entry : entry.id}><TechnologyMark entry={entry} /><span>{typeof entry === 'string' ? entry : entry.name}</span></li>)}</ul>
}

export function TechnologyCategory({ group, language }: { group: TechnologyGroup; language: Language }) {
  const { details, expanded, toggle } = useAnimatedDisclosure()
  const entries = group.items.map((item, index) => typeof item === 'string' ? { id: `legacy-${index}`, published: true, name: item, icon: 'semantic:code', featured: index < 5 } : item)
  const representative = entries.filter((item) => item.featured).slice(0, 5)
  const additional = entries.filter((item) => !item.featured)
  return <div className="technology-category">
    <h2 data-lang-text>{localized(group.name, group.nameEn, language)}</h2>
    <TechnologyList items={representative} />
    {additional.length > 0 && <details className="technology-more" ref={details}>
      <summary onClick={toggle} aria-expanded={expanded}><span data-lang-text>{expanded ? language === 'ko' ? '접기' : 'Show less' : language === 'ko' ? `+${additional.length}개 더 보기` : `View ${additional.length} more`}</span><Icon name="chevronDown" /></summary>
      <div data-disclosure-panel><TechnologyList items={additional} /></div>
    </details>}
  </div>
}

// The homepage shows a small cross-category selection of the full inventory; items are referenced
// by ID rather than duplicated so the two presentations never drift out of sync.
export function HomepageTechShowcase({ homepageUses, uses, language, moreHref, moreLabel }: {
  homepageUses: NonNullable<SiteContent['homepageUses']>; uses: NonNullable<SiteContent['uses']>; language: Language; moreHref: string; moreLabel: string
}) {
  const allItems = new Map<string, TechnologyEntry>()
  for (const group of uses) for (const item of group.items) if (typeof item !== 'string') allItems.set(item.id, item)
  return <div className="home-tech-showcase">
    <div className="home-tech-grid">{homepageUses.map((category) => <div key={category.id} className="home-tech-category">
      <h3 data-lang-text>{localized(category.name, category.nameEn, language)}</h3>
      <ul className="home-tech-list">{category.itemIds.map((id) => { const item = allItems.get(id); if (!item || typeof item === 'string') return null; return <li key={id}><TechnologyMark entry={item} /><span>{item.name}</span></li> })}</ul>
    </div>)}</div>
    <a className="home-tech-more" href={moreHref}><span data-lang-text>{moreLabel}</span><span aria-hidden="true"> →</span></a>
  </div>
}
