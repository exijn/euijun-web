# exijn.com

한의준의 개인 프로필·디지털 명함·활동 허브입니다. 명함 QR로 접속하는 모바일 방문자를 우선합니다. 공개 화면은 한국어 `/`와 영어 `/en`을 지원하고, 상세 기술 경험은 별도의 포트폴리오 PDF로 관리합니다.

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
| `src/ProfileSite.tsx`, `src/profile.css` | 공개 페이지와 관리자 미리보기 공통 렌더러·디자인 |
| `src/contact.ts` | 이메일 복사·공유·vCard |
| `admin/` | 별도 인증 뒤 제공되는 한국어 편집기 |
| `server/` | OAuth, 세션, CSRF, 업로드 검증, GitHub PR 저장 |
| `api/index.js` | 빌드가 생성하는 Vercel 함수 진입점 |
| `docs/archive/initial-content.json` | 초기 콘텐츠 보존본 |

## 콘텐츠 편집

관리자 경로 `/manage`는 GitHub OAuth 인증 뒤에만 열립니다. 편집기는 `content/site.json`을 불러와 검증·미리보기·변경 검토를 거친 뒤 GitHub PR을 만듭니다. 최신 SHA가 달라지면 저장을 중단합니다. PR 병합 전 공개 화면은 바뀌지 않습니다. 로컬 파일을 직접 수정할 때도 동일한 Zod 검증을 통과해야 합니다.

편집 가능한 항목: 한국어·영어 프로필, 3:4 사진, 공개 링크 순서·표시 여부, 대표/작은 프로젝트와 상태·링크, 요즘, 활동, 직접 만든 오픈소스와 외부 기여, 글, 관심사, PDF. 빈 글·관심사·PDF는 공개 화면에서 숨깁니다. 구형 버전-3 콘텐츠는 새 선택 필드 없이도 유효하며, 새 항목을 공개할 때는 두 언어를 모두 입력하는 것이 원칙입니다. `published: false`는 사이트 표시만 막으며 Git 저장소의 비밀 보호 기능이 아닙니다.

사진 업로드는 서버가 정적 이미지 형식·크기·픽셀 수를 검사하고 메타데이터 없는 WebP로 다시 저장합니다. 최대 600×800 안에서 원래 비율을 유지하며 공개 화면은 3:4 틀에 중앙을 표시합니다. 포트폴리오 PDF는 Vercel Blob의 `portfolio/` URL과 파일 헤더를 서버가 확인한 뒤 반영합니다. Blob 저장소가 없으면 업로드만 비활성화됩니다. 한국어 PDF만 있을 때 영어 화면은 그 언어를 명시합니다.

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

Pretendard는 `content/site.json`과 공개·관리자 UI 문자에 맞춰 서브셋합니다. 새로운 한글 문구를 추가한 뒤 `npm run fonts:subset`을 실행하세요. 이름·사진·소개가 바뀌면 `npm run og:generate`로 한국어·영어 공유 이미지를 다시 만듭니다. Playwright는 로컬 `localhost:4175` 합성 서버와 Chromium에서 공개/관리자 화면을 검증하며 스크린샷은 `docs/screenshots/mission/`에 저장합니다. 실제 OAuth, Blob, 배포 결과는 로컬 합성 테스트와 별개입니다.

디자인·제품 기준: [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md). 보안과 배포 설정은 [관리자 설정 안내](docs/admin-setup.md)를 확인하세요.
