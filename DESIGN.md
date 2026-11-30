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

## Motion

Central CSS tokens in `src/profile.css`: micro 180ms, content 300ms, hero 760ms, easing `cubic-bezier(.16, 1, .3, 1)`. The entrance overlaps a 460ms header reveal, an 820ms background reveal, a masked portrait, a vertical name reveal, secondary copy, individual social links at 65ms intervals, and individual actions. Text and actions remain usable from the first paint. The sequence finishes in roughly one second and does not restart on language or theme changes.

A single passive scroll listener schedules one animation frame and writes CSS progress/fold variables; a `ResizeObserver` reschedules after content changes. Incoming sections move a restrained distance, headings reveal from a shallow bottom clip, and short brand lines grow from the reading edge. Activity and project rows move individually as they enter; their markers assemble with the row. Outgoing sections recede only near the upper viewport boundary. The same progress values reverse on upward scroll. Mobile distances are smaller. Layout height remains fixed and there is no scroll snapping or forced smooth-scroll engine.

At reduced motion, assembly, clipping, scroll movement, and transitions end immediately, and all content is fully visible. Focus within a section cancels its fold transform and heading clip. Future motion changes must preserve text readability before the reading region and keep all controls reachable.

## Interaction and accessibility

The header is name-only, with compact section navigation, KO/EN controls, and a Light/Dark/System selector. Its background changes on scroll while its height stays fixed to avoid layout shifts. Language switching preserves the current reading section's position. Mobile navigation is a small expandable list. Focus rings, 44px-class actions, semantic headings, native `<details>` side projects, status feedback, safe external links, and reduced-motion behavior are required. The first viewport remains useful while the entrance animation plays.

## Localization and publication

Korean `/` and English `/en` are separate static HTML entry points produced by Vite, each with title, description, canonical, hreflang, Open Graph, and JSON-LD metadata. Client language switching updates visible copy and metadata without a full-page jump. All published content is validated in `shared/content.ts`; optional new fields allow older version-3 content to load without dropping its verified data. Editors should enter both language fields before publishing a new item. Admin authentication and private-bundle boundaries are unchanged.
