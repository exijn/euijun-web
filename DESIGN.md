# Design — A profile in motion

## Direction

Soft monochrome with the business card colors. The portrait, name, short introduction, and actions assemble on entry. Subsequent sections unfold into a restrained editorial page. Motion adds continuity to reading; the page is complete without it. Attio informed the layered timing, typography, and reversible scroll progression, not the site's graphics, copy, or layout.

## Tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| Background | `#EDEEF0` | `#26272B` | Page and browser theme color |
| Surface | `#F7F7F8` | `#303137` | Controls and hero base |
| Secondary surface | `#E4E6EA` | `#393B42` | Hover and quiet layers |
| Text | `#282C36` | `#E5E7EB` | Main copy |
| Muted | `#606570` | `#BDC0C9` | Supporting copy |
| Line | `#D5D7DC` | `#454750` | Dividers |
| Brand pale | `#DCE2F0` | `#DCE2F0` | Hero in light mode, focus and type accents in dark mode |
| Brand surface | `#DCE2F0` | `#434958` | Profile and owned open source |
| Brand slate | `#53586A` | `#53586A` | Contact area, actions and scroll accents |
| Brand ink | `#282C36` | `#282C36` | Text on pale brand |

The page is mostly neutral. Pale brand color anchors the light profile and owned open-source item; a slate-derived surface fills those roles in dark mode. Slate also anchors contact, the portfolio action, timeline markers, and scroll-linked lines. Public color tokens live in `src/profile.css`; the older global sheet still supports legacy/admin elements and loads before the public sheet. Explicit dark and system dark share the same public variables, including hover and label colors. No gradient, glow, glass, heavy shadow, decorative logo, or repetitive card grid.

## Typography and layout

Self-hosted Pretendard, with Korean first. The font subset is regenerated with `npm run fonts:subset` when UI or content text changes. The content width is 1040px including side padding, with a narrower reading column inside editorial sections. The 3:4 portrait is 174px wide on laptop and 104–122px on mobile. The original square source is preserved; the derived portrait is a center crop with no face retouch or stretch.

On phones the identity sits beside the portrait, while the introduction and actions span the width below. On laptops the portrait, identity, and primary actions occupy one compact profile composition. Service rows, a light timeline, and a compact expandable side-project list provide distinct section rhythms.

## Motion Design V3

The motion direction is scroll-driven assembly → stable reading → disassembly. Each scene has a natural-flow trigger and an untransformed measurement boundary. The same scrubbed timeline maps scroll position to state, so reverse scrolling retraces the scene instead of relying on one-way entrance state. There is no pinning, snapping, scroll hijacking, or animated document height.

The existing CSS entrance sequence remains responsible for the first 700–1000ms: header, expanding hero surface, masked 3:4 portrait, masked name, staggered identity, links, and actions. The page is readable and usable from first paint. Scroll motion uses GSAP 3.15.1 with ScrollTrigger; `src/motion/useProfileMotion.ts` loads the engine asynchronously, and `src/motion/engine.ts` scopes all timelines to the profile root with `gsap.context()`. The engine is split into a lazy Vite chunk so the QR landing path does not pay its transfer cost before mount. ScrollTrigger's scrubbed timelines use no smoothing lag, keeping states tied to the current scroll position.

Scene choreography is intentionally distinct:

- **Hero:** portrait, name, supporting identity, introduction, individual social links, and actions follow separate paths as the profile leaves view; the pale surface contracts with a clipped edge. Returning to the top restores the settled composition.
- **About and other editorial sections:** section labels approach from the reading edge; headings reveal vertically; paragraphs and list items move on their own shorter timelines. A brand rule grows and recedes with its section.
- **Projects:** each row is its own trigger. Number/name, service description, metadata, and links assemble from left, below, and right. Row rules and accent markers grow with the row, then retract as the row exits.
- **Journey:** dates and descriptions move from opposite directions. The line draws in proportion to section progress and timeline markers connect in sequence.
- **Side projects:** native `details/summary` semantics remain. A cancellable Web Animations API height transition handles both opening and closing; `aria-expanded` tracks the control state. Layout changes schedule a safe ScrollTrigger refresh.
- **Open source and contact:** owned work uses a restrained clipped brand surface; representative contribution links settle individually. The contact scene assembles without an exit phase at the bottom edge.

Desktop movement tokens: hero ±25–56px, major section 20–48px, project labels ±34–52px, project descriptions 20px, links ±35–52px, timeline columns ±46px. Mobile uses 8–17px lateral travel and 16–26px vertical travel. Micro feedback remains 180ms; the entrance uses overlapping 460–820ms CSS timings; side-project expansion uses 320ms. `cubic-bezier(.16, 1, .3, 1)` remains the CSS settle curve. Scroll timelines use linear easing because their progress is directly scrubbed by position.

Responsive timelines are rebuilt at the 700px composition breakpoint. A `ResizeObserver`, portrait load, font readiness, language change, reduced-motion preference change, and explicit side-project layout event refresh the scoped setup. Each React effect reverts only its own GSAP context and removes its observers/listeners; StrictMode may mount and clean the same context safely. The editor preview uses the same renderer and a root-scoped context, with the document viewport as its scroller.

At `prefers-reduced-motion: reduce`, the engine does not initialize. CSS removes the intro masks/transitions and restores complete, visible content. Focus inside a scene overrides transformed/hidden presentation for that scene. Important links are never disabled or removed from the accessibility tree. Readable text uses translation and opacity only; no text `scaleY` is used.

The mobile-first implementation avoids per-frame application code and React scroll rerenders. ScrollTrigger batches scroll processing and updates timelines against stable section/row geometry. Transforms, opacity, one masked hero surface, and a clipped owned-project surface carry the motion. The lazy GSAP chunk is approximately 118KB raw / 46.1KB gzip; the public entry chunk remains approximately 349KB raw / 108.4KB gzip. Recheck these values after dependency or asset changes.

## Interaction and accessibility

The header is name-only, with compact section navigation, KO/EN controls, and a Light/Dark/System selector. Its background changes on scroll while its height stays fixed to avoid layout shifts. Language switching preserves the current reading section's position. Mobile navigation is a small expandable list. Focus rings, 44px-class actions, semantic headings, native `<details>` side projects, status feedback, safe external links, and reduced-motion behavior are required. The first viewport remains useful while the entrance animation plays.

## Localization and publication

Korean `/` and English `/en` are separate static HTML entry points produced by Vite, each with title, description, canonical, hreflang, Open Graph, and JSON-LD metadata. Client language switching updates visible copy and metadata without a full-page jump. All published content is validated in `shared/content.ts`; optional new fields allow older version-3 content to load without dropping its verified data. Editors should enter both language fields before publishing a new item. Admin authentication and private-bundle boundaries are unchanged.
