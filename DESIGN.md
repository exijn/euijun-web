# Design - Layout refinement

## 방향

명함 QR에서 출발하는 개인 프로필과 서비스 쇼케이스. 홈페이지는 편집형 행과 간결한 목록을 사용한다. 다섯 상세 페이지는 같은 템플릿으로 프로젝트 자체를 설명한다. Pretendard의 한국어 가독성, 3:4 인물 사진, 기존 명함 색상 `#DCE2F0`, `#53586A`, `#282C36`을 유지한다. 실제 로고와 공개에 적합한 목업만 적용한다. 민감한 학생·운영 정보가 있는 원본은 공개하지 않고, 개인정보를 제거한 별도 설명용 재구성 이미지를 사용할 수 있다.

## 색상

| 용도 | 라이트 | 다크 |
| --- | --- | --- |
| 배경 | `#EDEEF0` | `#17181B` |
| 기본 표면 | `#F7F7F8` | `#222328` |
| 보조 표면 | `#E4E6EA` | `#2B2D33` |
| 경계 | `#D5D7DC` | `#34363D` |
| 주 텍스트 | `#282C36` | `#E5E7EB` |
| 보조 텍스트 | `#606570` | `#BDC0C9` |
| 브랜드 밝은 색 | `#DCE2F0` | `#DCE2F0` |
| 브랜드 표면 | `#DCE2F0` | `#303543` |
| 브랜드 슬레이트 | `#53586A` | `#53586A` |

공개 토큰은 `src/profile.css`에 둔다. 첫 페인트 테마는 HTML 인라인 설정 스크립트가 저장 선호도를 적용한다. `src/ProfileSite.tsx`와 `src/ProjectDetail.tsx`가 시스템 변경 및 브라우저 theme-color를 갱신한다. 관리자 미리보기는 같은 공개 스타일을 사용한다.

## Layout

The shared public container is 1232px wide at most, with 36px desktop side padding. The header, hero, sections, Connect, and footer share this boundary. Section headings sit above their content with one restrained line icon. Major section spacing, heading-to-content spacing, and internal group spacing use distinct values; About and Uses retain their own rhythms. Long prose retains a narrow reading measure. The hero portrait remains 3:4. The desktop profile card groups identity and labeled social rows, with Copy, ContactRound, and Share2 actions immediately below the identity area. On mobile the social rows form two columns when space permits.

현재 일반 홈페이지 섹션은 데스크톱 상하 90/94px, 좁은 화면에서는 67/71px 안팎의 안쪽 여백을 사용한다. 헤딩과 본문 간격은 데스크톱 34px, 모바일 27px이며 Portfolio와 Uses는 내용 밀도에 맞춘 작은 예외를 둔다. 상세 페이지의 주요 구획은 상하 약 55/58px, 모바일 40/44px로 나누고 본문은 16px·1.75 줄 간격을 사용한다. 상세 첫 화면에는 대표 목업과 작은 서비스 이용 버튼을 두고, 그 다음에 로고와 이름을 둔다. 기능과 기술은 데스크톱 2열·모바일 1열이다. 기술명 옆에는 작은 로컬 브랜드 아이콘 또는 의미 아이콘을 붙이며 저장소는 테두리 카드 대신 가벼운 행으로 표시한다. 각 수치는 실제 내용 끝과 다음 제목 사이의 시각적 거리를 확인하며 조정한다.

Main projects are editorial rows with a 52px square logo, one coherent information group, and a stable detail link. No visible row number is used. Side projects retain two columns on desktop but place each description below its name. Now and Events use two columns where space permits; Interests uses up to three. Event text shares a left edge within each year column; a linked project logo, name and arrow form one right-side action. Homepage Uses remains collapsed by default and reveals six categories with 25 representative technologies and the full-page link. Only its plus/minus indicator rotates during the roughly 400ms disclosure. The dedicated Uses pages display all 13 categories directly in two desktop columns or one mobile column. Small local logos accompany text labels; each category independently reveals additional items without expanding neighboring categories.

Project detail pages share a left edge across the heading, mockup frame, scoped metrics and facts, section rules, links, and pagination, with a 1020px maximum. Long paragraphs alone stay within a comfortable reading width. Images retain their intrinsic proportions with object-fit: contain, including the real Poppy mockup. Six service features, grouped technologies, version notes, and related repositories use the same reusable renderer.

The desktop TOC is independent of content width and fixed 14-24px from the actual viewport edge above 1300px, since it needs clearance outside the 1232px content column. The primary header navigation has its own, narrower threshold: it stays visible down to 900px (fitting comfortably inside the header itself, independent of the TOC's wider space requirement) and only then gives way to the header button's overlay menu; at 700px and below the menu becomes a single column. The TOC has no permanent panel: 7px neutral lines and a 14px active line. Hover and focus reveal a small theme-colored label. The menu closes on Escape, outside click, or section selection. Active section links use aria-current.

The homepage and detail pages share ThemeSelector: System, Light, and Dark are displayed in a small themed radio popover. Arrow keys, Enter, Escape, outside dismissal, and focus restoration are supported. The KO/EN selector remains a compact segmented control. Shared focus-visible styling is retained. Hero social icons have 42px hit targets without permanent borders; Connect reuses the same platform SVGs.

## Motion: one-time exploration

The first viewport is immediately visible. The lightweight IntersectionObserver reveal affects only an inner content group: opacity is primary, with at most 6px vertical movement over 650ms. The full-width section surface does not move. New animation starts only during downward exploration; skipped or visible content settles instantly on upward travel. Already revealed sections do not replay on theme or language changes. Direct anchors, focus, history restoration, reduced-motion preference, printing, and missing Observer support leave content available. GSAP and continuous scroll-linked motion are absent.

The homepage header shows primary navigation without repeating the owner's name. Its active item, the TOC marker, and the browser tab title use one active-section state; secondary sections leave the primary menu unselected. The homepage and detail pages share a 350ms scroll-direction header transition. Programmatic language-scroll correction does not change the header's visibility. The document flow does not move. Detail pages keep an explicit return link. Language-dependent text fades over 200ms out and 260ms in; TOC label visibility remains controlled solely by its own hover and focus rules. Native `details` remain open until their 400ms closing animation completes; interruption starts from the current rendered height. Uses rotates only its plus indicator. Reduced motion skips these transitions.

Language selection fades localized text out over 200ms with a 4px upward offset, then fades the new text in over 260ms. Portraits, project images, icons, surfaces, dividers, and the TOC rail stay in place. Rapid choices cancel pending timers; reduced-motion selection applies immediately. The Portfolio section follows About and uses the fixed `/portfolio/portfolio.pdf` asset only after an explicit published state. Preparing shows a status without an active PDF link. Uploaded Blob PDFs may override the fixed path; removing the override restores it. Files in `public/` remain directly accessible even when the UI is preparing.

The browser icon is a minimal monochrome head-and-shoulders silhouette, not initials. public/favicon.svg is the source. npm run icons:generate produces 16/32px PNGs, a two-size ICO, and a 180px Apple touch icon. The site has no PWA manifest. Icon links use ?v=2 to distinguish them from the earlier cached design.

## 접근성과 운영

섹션 순서와 헤딩 구조, 스킵 링크, 상태 메시지, 3:4 사진 alt, 1:1 로고와 16:9 목업, 안전한 외부 링크, native details, 키보드 목차, 모션 감소, 두 언어의 UI 문구를 유지한다. 사이트맵과 정적 HTML 메타데이터는 게시된 프로젝트 상세 경로를 포함한다. 이미지를 교체한 뒤에는 빌드와 배포가 필요하다. 실제 이미지와 상세 설명이 오기 전에는 선택 항목을 비워 두며 허위 내용을 넣지 않는다.
