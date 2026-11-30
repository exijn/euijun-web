# Design — A profile in motion

## Direction

Soft monochrome with the business card colors. The portrait, name, short introduction, and actions assemble on entry. Subsequent sections unfold into a restrained editorial page. Motion adds continuity to reading; the page is complete without it. Attio informed the layered timing, typography, and reversible scroll progression, not the site's graphics, copy, or layout.

## Tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| Background | `#F3F4F6` | `#202124` | Page |
| Surface | `#FAFAFB` | `#292B30` | Controls |
| Text | `#25272D` | `#E8E9ED` | Main copy |
| Muted | `#5C616B` | `#BDC0C9` | Supporting copy |
| Line | `#DFE2E8` | `#3D4048` | Dividers |
| Brand pale | `#DCE2F0` | `#DCE2F0` | Hero, highlights, focus |
| Brand slate | `#53586A` | `#53586A` | Contact area, actions |
| Brand ink | `#282C36` | `#282C36` | Text on pale brand |

The page is mostly neutral. Pale brand color anchors the profile and owned open-source item; slate anchors contact. No gradient, glow, glass, heavy shadow, decorative logo, or repetitive card grid.

## Typography and layout

Self-hosted Pretendard, with Korean first. The font subset is regenerated with `npm run fonts:subset` when UI or content text changes. The content width is 1040px including side padding, with a narrower reading column inside editorial sections. The 3:4 portrait is 174px wide on laptop and 104–122px on mobile. The original square source is preserved; the derived portrait is a center crop with no face retouch or stretch.

On phones the identity sits beside the portrait, while the introduction and actions span the width below. On laptops the portrait, identity, and primary actions occupy one compact profile composition. Service rows, a light timeline, and a compact expandable side-project list provide distinct section rhythms.

## Motion

Central CSS tokens in `src/profile.css`: micro 180ms, content 300ms, hero 700ms, easing `cubic-bezier(.16, 1, .3, 1)`. The photograph, name, role, introduction, and links have small staged entry movements. A single passive scroll listener schedules one animation frame and updates progress CSS variables for incoming sections and their list items. Reversing scroll reverses those values. Layout height remains fixed and no scroll snapping or forced smooth-scroll engine is used.

At reduced motion, assembly, scroll movement, and transitions end immediately, and all content is fully visible. Focus within a section cancels its fold transform. Future motion changes must preserve text readability before the reading region and keep all controls reachable.

## Interaction and accessibility

The header is name-only, with compact section navigation, KO/EN controls, and a Light/Dark/System selector. Mobile navigation is a small expandable list. Focus rings, 44px-class actions, semantic headings, native `<details>` side projects, status feedback, safe external links, and reduced-motion behavior are required. The first viewport remains useful while the entrance animation plays.

## Localization and publication

Korean `/` and English `/en` are separate static HTML entry points produced by Vite, each with title, description, canonical, hreflang, Open Graph, and JSON-LD metadata. Client language switching updates visible copy and metadata without a full-page jump. All published content is validated in `shared/content.ts`; optional new fields allow older version-3 content to load without dropping its verified data. Editors should enter both language fields before publishing a new item. Admin authentication and private-bundle boundaries are unchanged.
