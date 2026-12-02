# exijn.com

한의준의 개인 프로필·디지털 명함·활동 허브이자 간결한 프로젝트 쇼케이스입니다. 명함 QR로 접속하는 모바일 방문자를 우선합니다. 공개 홈페이지는 한국어 `/`와 영어 `/en`, 대표 프로젝트 상세는 `/projects/{slug}`와 `/en/projects/{slug}`를 지원합니다. 개인 기술 성과는 별도의 포트폴리오 PDF로 관리합니다.

## 실행

Node.js 24 이상과 npm을 사용합니다.

```powershell
npm ci
npm run dev
```

공개 화면 개발 서버: <http://127.0.0.1:5173>. 실제 서버 라우팅과 관리자 경로는 `npm run build` 후 `npm start`로 확인합니다. 기본 주소는 <http://localhost:4174>입니다. `npm run preview`는 정적 공개 빌드만 제공합니다.

## 구조

| 위치 | 역할 |
| --- | --- |
| `content/site.json` | 공개 가능한 사실과 편집 초안의 기준 파일 |
| `shared/content.ts` | Zod 검증과 빌드 전 비공개 항목 필터 |
| `shared/metadata.ts` | 한국어·영어 정적 메타데이터 |
| `src/ProfileSite.tsx`, `src/ProjectDetail.tsx`, `src/profile.css` | 공개 홈페이지·상세 페이지·관리자 미리보기 공통 렌더러·디자인 |
| `src/motion/useOneTimeReveal.ts` | 처음 아래로 탐색할 때만 실행하는 섹션 reveal |
| `src/contact.ts` | 이메일 복사·공유·vCard |
| `admin/` | 별도 인증 뒤 제공되는 한국어 편집기 |
| `server/` | OAuth, 세션, CSRF, 업로드 검증, GitHub PR 저장 |
| `api/index.js` | 빌드가 생성하는 Vercel 함수 진입점 |
| `docs/archive/initial-content.json` | 초기 콘텐츠 보존본 |

## 콘텐츠 편집

관리자 경로 `/manage`는 GitHub OAuth 인증 뒤에만 열립니다. 편집기는 `content/site.json`을 불러와 검증·미리보기·변경 검토를 거친 뒤 GitHub PR을 만듭니다. 최신 SHA가 달라지면 저장을 중단합니다. PR 병합 전 공개 화면은 바뀌지 않습니다. 로컬 파일을 직접 수정할 때도 동일한 Zod 검증을 통과해야 합니다.

편집 가능한 항목: 한국어·영어 프로필, 3:4 사진, 공개 링크·Discord 사용자명 복사, About, Now, 대표/작은 프로젝트, 상세 페이지·로고·목업·기능·다중 링크·미디어, Journey, 직접 만든 오픈소스와 외부 기여, 행사, 관심사, Uses, PDF. 대표 프로젝트는 양언어 개요·배경·대상·운영 정보·향후 방향, 공개 범위가 분명한 이용 지표, 사실 항목, 특징, 분야별 기술, 역할별 링크, 실제 이미지 여부와 설명도 편집할 수 있습니다. 미리보기에서 홈·상세, 모바일·노트북, 두 언어와 두 테마를 확인할 수 있습니다. 구형 버전-3 콘텐츠는 새 선택 필드 없이도 유효합니다. `published: false`는 사이트 표시만 막으며 Git 저장소의 비밀 보호 기능이 아닙니다.

홈페이지 섹션 순서는 Profile → About → Portfolio → Now → Main Projects → Journey → Side Projects → Open Source → Events & Community → Interests → Uses → Connect입니다. 홈페이지 Uses는 새 방문마다 접혀 시작하며 제목 전체를 눌러 여섯 분류의 대표 도구 25개와 전체 목록 링크를 볼 수 있습니다. 접고 펼치는 동작은 약 400ms이며 언어·테마 변경에도 열림 상태를 유지합니다. 별도 `/uses` 및 `/en/uses` 페이지는 13개 분류의 대표 도구 58개를 바로 보여주고, 분류별 독립 펼치기로 나머지 33개를 표시합니다. 개인 Uses와 프로젝트별 기술 스택은 서로 다른 자료입니다. 관리자에서는 기술의 공개·대표 여부, 순서, 이름, 등록된 로컬 아이콘을 수정할 수 있습니다. 아이콘 출처와 라이선스는 [기술 아이콘 문서](docs/technology-icons.md)에 기록합니다. 프로필 카드에는 브랜드 아이콘과 이름을 함께 보여주는 연락 버튼, 이메일 복사·연락처 저장·프로필 공유 작업을 둡니다. 메인 프로젝트 5개의 공개 이름은 GOMS, Washer, GSMC, GSMSV, Poppy이며 기존 소문자 slug를 유지합니다. 상세 페이지는 게시 상태인 항목만 생성하고 공개합니다. 없는 기술·플랫폼·기능·서비스 링크는 비워 두면 화면에 표시되지 않습니다.

프로젝트 상세의 공개 순서는 대표 이미지 → 서비스 이용 링크 → 프로젝트 이름 → 소개와 이용 지표 → 현재 운영·개발 사실 → 주요 기능 → 분야별 기술 → 현재 관련 저장소 → 프로젝트 이동입니다. 배경·하이라이트·향후 방향 및 이전 버전 기록은 편집 데이터에 보존하되 별도 공개 단락으로 반복하지 않습니다. `published: false` 및 `historical` 링크로 이전 기록을 구분합니다. GSMSV는 운영 중인 V1의 확인된 기능과 참여 중인 V2 개발 기술·저장소를 별도로 표시합니다. 프로젝트 기술 로고는 개인 Uses 목록을 바꾸지 않고 같은 로컬 아이콘 카탈로그에서 참조합니다.

행사 기록의 AI TECH+ 2025 명칭과 2025년 10월 15–17일 광주 김대중컨벤션센터 개최 정보는 [주최 측 행사 안내](https://kdjcenter.gjto.or.kr/events/40277/view)로 확인했습니다. 개인 부스 운영은 소유자 확인 내용이며 외부 출처의 개인 참가 검증으로 표현하지 않습니다.

새 프로젝트의 상세 페이지를 게시하면 빌드가 해당 slug의 한국어·영어 HTML 진입점을 자동 생성합니다. 추가 프로젝트는 로고와 16:9 목업 이미지를 먼저 등록해야 합니다. 생성된 진입점은 Git에 커밋하지 않으며 공개 URL과 메타데이터는 빌드된 파일에서 확인합니다.

### 프로젝트 이미지 교체

기본 로고 경로는 `public/images/projects/{slug}-logo.png`입니다. GOMS·Washer·GSMC의 목업에 등장하는 학생 이름과 기록은 소유자가 확인한 가상의 시연 데이터이므로 원본 목업을 그대로 `{slug}-mockup.png`에 사용합니다. GSMSV는 아직 공개 가능한 실제 화면이 없어 자리표시자 이미지를 유지하며, Poppy는 기존 실제 이미지를 사용합니다. 이미지를 교체할 때는 먼저 전체 해상도로 실제 개인정보·인증 정보·내부 인프라 정보가 있는지 검토하고, 문제가 없는 경우에만 원본을 `public/`에 그대로 넣은 뒤 관리자에서 경로·실제/자리표시자 상태·한국어/영어 대체 텍스트·캡션을 함께 수정합니다. 관리자에서 검증된 로고·목업을 업로드하거나 기본 경로로 되돌릴 수 있습니다. CDN·브라우저 캐시가 이전 이미지를 잠시 보일 수 있으며, 관리자 업로드 경로에는 해시가 붙습니다.

프로젝트 링크는 Website, Apple App Store, Google Play, GitHub Server/Web/App/Agent/Other, Documentation, Demo, Other 유형을 지원합니다. URL이 없으면 링크를 만들지 않습니다. 오픈소스 섹션의 `10+`는 확인된 외부 병합 PR 10건을 기준으로 한 하한이며 대표 기여 6건은 관리자에 저장된 ID 순서대로 표시합니다. 개인·교내 팀 PR은 포함하지 않습니다.

공개 소셜 아이콘은 저장소에 포함된 SVG를 사용합니다. GitHub·Instagram·Discord는 [Simple Icons](https://simpleicons.org/), LinkedIn은 [Font Awesome Free의 LinkedIn 아이콘](https://fontawesome.com/icons/linkedin-in?f=brands&s=solid)(CC BY 4.0)에서 가져왔습니다. LinkedIn 아이콘의 저작권 표시는 SVG 파일에 남겨 두었습니다.

사진 업로드는 서버가 정적 이미지 형식·크기·픽셀 수를 검사하고 메타데이터 없는 WebP로 다시 저장합니다. 최대 600×800 안에서 원래 비율을 유지하며 공개 화면은 3:4 틀에 중앙을 표시합니다. 포트폴리오 기본 파일은 `public/portfolio/portfolio.pdf`이며 배포 후 `/portfolio/portfolio.pdf`로 제공됩니다. 같은 파일명으로 교체해도 코드나 콘텐츠 경로 수정은 필요 없지만 재빌드·재배포가 필요합니다. 관리자에서 공개 상태를 별도로 `공개`로 바꿔야 보기·다운로드 링크가 나타납니다. `준비 중`에는 링크가 없고 `숨김`에는 섹션도 없습니다. 공개 폴더 파일은 링크가 없어도 직접 접근할 수 있으므로 비공개 문서를 두면 안 됩니다. 기존 Vercel Blob 업로드는 선택적 재정의 경로로 유지하며, 관리자는 이를 해제해 기본 경로로 되돌릴 수 있습니다. Blob URL과 파일 헤더는 서버가 확인합니다. Blob 저장소가 없으면 업로드만 비활성화됩니다.

공개용 이메일과 링크만 넣으세요. URL은 안전한 HTTPS 또는 이메일 링크 형식만 허용하고, HTML은 입력받지 않습니다. 라이브 블로그·GitHub 요청에 의존하지 않습니다. 관리자의 인증과 저장 절차는 [관리자 설정 안내](docs/admin-setup.md), 콘텐츠 근거는 [확인 기록](docs/content-sources.md)을 참고하세요.

## 빌드와 검증

```powershell
npm run fonts:subset
npm run og:generate
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
git diff --check
```

Pretendard는 `content/site.json`과 공개·관리자 UI 문자에 맞춰 서브셋합니다. 새로운 한글 문구를 추가한 뒤 `npm run fonts:subset`을 실행하세요. 이름·사진·소개가 바뀌면 `npm run og:generate`로 한국어·영어 공유 이미지를 다시 만듭니다. Playwright는 로컬 `localhost:4175` 합성 서버와 Chromium에서 공개/관리자 화면을 검증합니다. 실제 OAuth, Blob, 배포 결과는 로컬 합성 테스트와 별개입니다. 첫 화면은 즉시 표시되고, 새 문서 방문마다 새로 시작되는 아래 방향 Fade Reveal은 해당 방문 중 각 섹션에 한 번만 적용됩니다. 언어·테마 변경은 펼침 상태와 이미 본 섹션을 초기화하지 않습니다. 홈페이지와 프로젝트 상세의 헤더는 같은 방향 감지 규칙을 사용하며 언어 전환에 따른 프로그램 스크롤은 숨김 신호로 취급하지 않습니다. 목차는 데스크톱 오른쪽과 모바일 헤더에 있습니다. `#top`과 맨 위 이동은 실제 문서 맨 위로 이동합니다.

디자인·제품 기준: [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md). 보안과 배포 설정은 [관리자 설정 안내](docs/admin-setup.md)를 확인하세요.

## Browser icon

The monochrome person silhouette in `public/favicon.svg` is the source for the browser icons. After editing it, run `npm run icons:generate` to update `favicon-16x16.png`, `favicon-32x32.png`, `favicon.ico`, and `apple-touch-icon.png`. The HTML uses a versioned icon query (`?v=2`) for cache separation. The site has no PWA manifest. Build and deploy to publish changed icons.
