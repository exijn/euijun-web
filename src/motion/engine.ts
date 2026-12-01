import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

type Piece = {
  node: Element | null
  x?: number
  y?: number
  exitX?: number
  exitY?: number
  at?: number
  duration?: number
}

const select = (root: Element, selector: string) => root.querySelector(selector)
const selectAll = (root: Element, selector: string) => [...root.querySelectorAll(selector)]

// One scrubbed timeline owns each element's approach, stable interval, and exit.
// The trigger is always an untransformed section or row, so its geometry is stable.
function scene(trigger: Element, pieces: Piece[], start = 'top 90%', end = 'bottom 5%', exit = true) {
  const timeline = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger, start, end, scrub: true, invalidateOnRefresh: true },
  })
  for (const piece of pieces) {
    if (!piece.node) continue
    timeline.fromTo(piece.node,
      { x: piece.x ?? 0, y: piece.y ?? 0 },
      { x: 0, y: 0, duration: piece.duration ?? .27, immediateRender: true },
      piece.at ?? 0,
    )
    if (exit) timeline.to(piece.node, {
      x: piece.exitX ?? 0, y: piece.exitY ?? -18, duration: .25,
    }, .75 + (piece.at ?? 0) * .12)
  }
  return timeline
}

function buildMotion(root: HTMLElement, mobile: boolean) {
  const hero = select(root, '.hero-section')
  if (hero) {
    const portrait = select(hero, '.portrait-motion')
    const name = select(hero, '.name-reveal')
    const role = select(hero, '.hero-role')
    const intro = select(hero, '.hero-intro')
    const secondary = select(hero, '.secondary-name')
    const social = selectAll(hero, '.hero-link-motion')
    const actions = selectAll(hero, '.quick-action-motion')
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, start: mobile ? 'top top-=90' : 'top top-=120',
        end: 'bottom top+=80', scrub: true, invalidateOnRefresh: true,
      },
    })
    if (portrait) timeline.to(portrait, { x: mobile ? -14 : -56, y: mobile ? -12 : -20, duration: 1 }, 0)
    if (name) timeline.to(name, { x: mobile ? 12 : 52, y: -10, duration: 1 }, 0)
    if (secondary) timeline.to(secondary, { x: mobile ? 9 : 32, y: -15, duration: 1 }, 0)
    if (role) timeline.to(role, { x: mobile ? 8 : 25, y: -17, duration: 1 }, 0)
    if (intro) timeline.to(intro, { x: mobile ? 0 : 18, y: -28, duration: 1 }, 0)
    social.forEach((node, index) => timeline.to(node, { x: (index % 2 ? 1 : -1) * (mobile ? 8 : 25), y: -14 - index * 3, duration: 1 }, 0))
    actions.forEach((node, index) => timeline.to(node, { x: (index % 2 ? 1 : -1) * (mobile ? 5 : 16), y: 18 + index * 3, duration: 1 }, 0))
    timeline.to(select(hero, '.hero-card'), { '--hero-scroll-inset': mobile ? '5%' : '9%', duration: 1 }, 0)
  }

  for (const section of selectAll(root, '.editorial-section')) {
    const label = select(section, '.section-label')
    const heading = select(section, '.unfold-inner > h2')
    const timeline = scene(section, [
      { node: label, x: mobile ? -8 : -38, y: 8, exitX: mobile ? -8 : -22, exitY: -8 },
      { node: heading, x: mobile ? 0 : 20, y: mobile ? 26 : 48, exitX: mobile ? 0 : 22, exitY: -25, at: .05, duration: .31 },
    ], 'top 90%', 'top -22%')
    timeline.fromTo(section, { '--section-rule': 0 }, { '--section-rule': 1, duration: .3, immediateRender: true }, .02)
    timeline.to(section, { '--section-rule': .35, duration: .25 }, .75)
  }

  const about = select(root, '#about')
  if (about) scene(about, selectAll(about, '.about-content > p').map((node, index) => ({
    node, x: mobile ? 0 : 16 + index * 8, y: mobile ? 24 : 42,
    exitX: mobile ? 0 : 17, exitY: -20, at: .05 + index * .08, duration: .34,
  })), 'top 92%', 'bottom 8%')

  for (const row of selectAll(root, '#now .now-list li')) {
    scene(row, [
      { node: select(row, 'strong'), x: mobile ? -10 : -40, exitX: mobile ? -10 : -26 },
      { node: select(row, 'span'), x: mobile ? 0 : 28, y: mobile ? 24 : 30, exitX: mobile ? 0 : 20, at: .08 },
    ])
  }

  for (const row of selectAll(root, '.project-row')) {
    const timeline = scene(row, [
      { node: select(row, '.project-heading'), x: mobile ? -17 : -52, exitX: mobile ? -14 : -34, exitY: -8 },
      { node: select(row, '.project-info > p'), y: mobile ? 16 : 20, exitY: -16, at: .045, duration: .29 },
      { node: select(row, '.project-meta'), x: mobile ? 5 : 12, y: mobile ? 16 : 20, exitY: -16, at: .07, duration: .29 },
      { node: select(row, '.project-actions'), x: mobile ? 14 : 52, y: mobile ? 8 : 0, exitX: mobile ? 15 : 35, exitY: -8, at: .15 },
    ])
    timeline.fromTo(row, { '--row-accent': 0, '--row-rule': 0 }, { '--row-accent': 1, '--row-rule': 1, duration: .3, immediateRender: true }, .02)
    timeline.to(row, { '--row-accent': 0, '--row-rule': 0, duration: .25 }, .75)
  }

  const journey = select(root, '#journey')
  if (journey) {
    gsap.fromTo(select(journey, '.journey-list'), { '--journey-line': 0 }, {
      '--journey-line': 1, ease: 'none', immediateRender: true,
      scrollTrigger: { trigger: journey, start: 'top 84%', end: 'bottom 30%', scrub: true, invalidateOnRefresh: true },
    })
    for (const row of selectAll(journey, '.journey-list li')) {
      const timeline = scene(row, [
        { node: select(row, '.journey-date'), x: mobile ? -10 : -46, exitX: mobile ? -9 : -30 },
        { node: select(row, '.journey-copy'), x: mobile ? 10 : 46, y: mobile ? 17 : 0, exitX: mobile ? 8 : 28, at: .07, duration: .3 },
      ])
      timeline.fromTo(row, { '--marker-progress': 0 }, { '--marker-progress': 1, duration: .22, immediateRender: true }, .1)
      timeline.to(row, { '--marker-progress': .45, duration: .25 }, .75)
    }
  }

  for (const row of selectAll(root, '.side-list details')) {
    scene(row, [
      { node: select(row, 'summary span:first-child'), x: mobile ? -12 : -42, exitX: mobile ? -10 : -25 },
      { node: select(row, 'summary small'), x: mobile ? 0 : 26, y: mobile ? 18 : 20, exitX: mobile ? 0 : 20, at: .07 },
      { node: select(row, '.detail-plus'), x: mobile ? 8 : 22, exitX: mobile ? 8 : 20, at: .13 },
    ])
  }

  const owned = select(root, '.owned-oss')
  if (owned) {
    const timeline = scene(owned, [
      { node: select(owned, 'small'), x: mobile ? -8 : -26, exitX: mobile ? -8 : -20 },
      { node: select(owned, 'strong'), x: mobile ? -12 : -46, exitX: mobile ? -10 : -30, at: .05 },
      { node: select(owned, 'span span'), y: mobile ? 22 : 32, exitY: -19, at: .1 },
      { node: select(owned, '.out-arrow'), x: mobile ? 10 : 40, exitX: mobile ? 10 : 25, at: .15 },
    ])
    timeline.fromTo(owned, { clipPath: 'inset(0 14% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: .35, immediateRender: true }, 0)
    timeline.to(owned, { clipPath: 'inset(0 5% 0 0)', duration: .25 }, .75)
  }
  for (const row of selectAll(root, '.contributions li')) {
    scene(row, [
      { node: select(row, 'strong'), x: mobile ? -10 : -34, exitX: mobile ? -9 : -20 },
      { node: select(row, 'span:not(.out-arrow)'), y: mobile ? 18 : 25, exitY: -15, at: .07 },
      { node: select(row, '.out-arrow'), x: mobile ? 8 : 28, exitX: mobile ? 8 : 18, at: .12 },
    ])
  }

  for (const row of selectAll(root, '.writing-list li, .interest-list li')) {
    scene(row, [
      { node: select(row, 'strong'), x: mobile ? -10 : -35, exitX: mobile ? -8 : -22 },
      { node: select(row, 'time, span'), y: mobile ? 18 : 25, exitY: -16, at: .08 },
    ])
  }

  const connect = select(root, '#connect')
  if (connect) {
    const timeline = scene(connect, [
      { node: select(connect, '.connect-inner > div:first-child'), x: mobile ? 0 : -48, y: mobile ? 30 : 0, at: 0 },
      ...selectAll(connect, '.connect-actions a').map((node, index) => ({ node, x: mobile ? 12 : 48, y: mobile ? 12 : 0, at: .06 + index * .06 })),
    ], 'top 92%', 'top 32%', false)
    timeline.fromTo(connect, { '--contact-reveal': 0 }, { '--contact-reveal': 1, duration: .45, immediateRender: true }, 0)
  }
}

export function createProfileMotion(root: HTMLElement, mobile: boolean) {
  const context = gsap.context(() => buildMotion(root, mobile), root)
  return { revert: () => context.revert(), refresh: () => ScrollTrigger.refresh(true) }
}
