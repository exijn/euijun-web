# Product — exijn.com

## Identity and audience

exijn.com is Han Euijun's personal profile, digital business card, and small activity hub. Many visitors arrive from a QR code on a physical card, often on a phone. They should quickly understand who he is, what he is doing, which services he has helped build, and how to contact him.

The site is for developers, recruiters, collaborators, people met at technology events, teachers, and acquaintances. It is not a résumé or a full technical portfolio. A separately maintained PDF can hold detailed experience when one is available.

## Information architecture

One page: profile and actions → about → current activities when verified → five main services → school and community activities → smaller projects → owned and external open source → verified writing and personal interests when available → contact. Empty or unverified categories stay hidden. `/` is Korean and `/en` is English. The printed QR entry URL remains `/`.

## Content rules

- `content/site.json` is the editable source. `shared/content.ts` validates it and strips unpublished items before the public bundle is built. The editor preview uses the same public renderer.
- Main projects are GOMS (외출제 관리), Washer, GSMC (교내 역량인증제 관리), GSMSV, and Poppy, in that order. The public view shows short descriptions, verified roles, optional status and period, and safe links. Earlier technical detail remains in the content file for later use.
- School activities, open-source work, and project status must have evidence. A merged external PR is not an employment or maintainer claim. Do not infer production status from repository activity.
- The public contact email and linked profiles come from existing authorized content. `published: false` controls website visibility but does not make repository data private.
- The Now and writing sections are manually maintained. No live GitHub or blog call is needed to render the page. An empty portfolio PDF URL hides its action.

## Product behaviors

- First-view contact actions include email copy, a public-only vCard, and Web Share with copy-link fallback.
- Language choice changes the route without overriding a direct language-specific URL. Static HTML for both routes includes localized metadata; interactive switching updates client metadata too.
- Light, dark, and system themes persist explicit selection. Reduced motion leaves every section readable and interactive.
- The separate GitHub OAuth editor retains session, CSRF, upload validation, Blob PDF verification, review, SHA conflict prevention, and PR publishing. Local redesign work does not deploy.

## Success criteria

A visitor can identify Euijun and choose a useful action in the first viewport. The page stays concise, factual, readable in Korean and English, keyboard accessible, and comfortable from 320px phones to laptop screens. The design remains suitable as roles and activities change over time.
