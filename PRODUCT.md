# Product — exijn.com

## 역할과 방문자

exijn.com은 한의준의 개인 프로필, 디지털 명함, 활동 기록과 서비스 소개 사이트다. 명함 QR로 접속하는 모바일 방문자가 첫 화면에서 이름, 관심사, 공개 연락 수단을 바로 찾을 수 있어야 한다. 홈페이지는 간결하게 유지하고, 자세한 기술적 성과와 개인 기여는 별도 포트폴리오 PDF에 둔다.

## 정보 구조

홈페이지 순서: Profile → About → Portfolio → Now → Main Projects → Journey → Side Projects → Open Source → Events & Community → Interests → Uses → Connect. Writing, Beyond Code, Gallery, Awards는 독립 공개 섹션으로 표시하지 않지만 기존 저장 콘텐츠는 유지한다. Uses는 기본 접힘 상태다. 오른쪽 데스크톱 목차와 모바일 헤더 목차는 실제 공개 섹션만 표시한다. Portfolio는 PDF가 준비 중일 때 상태만 보여주며 보기·다운로드 작업은 제공하지 않는다.

대표 프로젝트의 공개 이름은 GOMS, Washer, GSMC, GSMSV, Poppy 순서다. 개발·출시 역사와 저장소명에는 필요한 버전 정보를 유지한다. 홈페이지에는 로고, 짧은 서비스 설명, 역할, 참여 기간, 상태와 상세 이동을 표시한다. 기존 slug의 한국어 `/projects/:slug`와 영어 `/en/projects/:slug` 정적 페이지는 서비스 자체를 소개한다. 상세의 독서 순서는 대표 목업, 서비스 이용 링크, 프로젝트 소개, 이용 지표, 현재 운영·개발 사실, 주요 기능, 분야별 기술, 현재 관련 저장소, 이전·전체·다음 이동이다. 개발 배경과 중복 하이라이트·향후 방향은 별도 공개 단락으로 반복하지 않고 편집 자료에 보존한다. 이전 버전 저장소는 공개 목록에서 제외한다. GSMSV의 운영 중인 V1 소개와 참여 중인 V2 개발 사실·기술·저장소를 명확히 구분한다. 정보가 없으면 선택 영역을 숨긴다. 승인받은 사실 외에 수치·성과·링크를 추측하지 않는다.

## 데이터와 공개 기준

`content/site.json`은 편집 기준이다. `shared/content.ts`는 Zod 검증과 공개 항목 필터를 담당한다. 기존 schemaVersion 3 항목은 새 선택 필드 없이도 로드된다. 공개 프로젝트만 상세 페이지·사이트맵에 포함한다. 비공개 항목은 공개 번들 이전에 제외한다. `published: false`는 공개 표시 제어이며 공개 Git 저장소에 저장한 비밀의 보호 수단이 아니다.

외부 오픈소스 `10+`는 작성자 exijn의 병합된 외부 PR 10건을 재확인한 하한이다. 대표 목록은 저장된 ID 순서의 6건이다. 내부 조직 및 개인 저장소의 PR은 이 하한에 포함하지 않는다. 행사 날짜는 검증되지 않은 일자를 만들지 않고 승인된 연도만 표시한다. 이미지 자리표시자는 실제 화면이나 로고라고 주장하지 않는다.

## 상호작용과 접근성

초기 화면은 애니메이션 없이 즉시 보인다. 새 문서 방문·새 탭·새로고침은 각각 새로운 Fade Reveal 생명주기를 시작한다. 같은 문서 안에서 아래로 처음 탐색할 때 새 섹션만 IntersectionObserver로 한 번 나타난다. 위로 이동하거나 해당 문서에서 다시 방문해도 사라지거나 다시 실행되지 않는다. 언어·테마·접힘 상태 변경은 새 방문이 아니다. JavaScript·Observer가 없거나 모션 감소 설정이면 콘텐츠는 그대로 보인다. 키보드 초점과 직접 앵커 이동도 숨김 상태를 해제한다.

GitHub, LinkedIn, Instagram은 안전한 외부 링크다. Discord는 공개 사용자명 `e.jxn_2` 복사 동작이다. 프로필 카드의 오른쪽에 각 플랫폼 이름과 동작을 명시하고, 카드 안에 이메일 복사·연락처 vCard·공유 작업을 둔다. PDF 공개는 관리자의 명시적 상태 변경이 필요하다. 라이트·다크·시스템 테마와 한국어·영어를 지원하며 언어 전환 시 텍스트만 짧게 전환한다.

관리자 `/manage`는 GitHub OAuth, 세션, CSRF, 이미지 검증, Blob PDF 검증, 변경 검토, SHA 충돌 방지, GitHub PR 게시 방식을 유지한다. 일반 콘텐츠 수정은 코드 편집 없이 가능해야 한다. 실제 OAuth와 Blob 작업은 합성 로컬 테스트와 운영 인증 확인을 구분한다.

## Refined browsing layout

The public site uses a 1232px shared container and headings above section content. A subtle right-edge TOC appears on large screens, while smaller screens use the header TOC button. The theme selector is a keyboard-accessible popover shared by the homepage and project detail pages. Social rows have clear interaction states. Project rows favor a coherent logo-and-content group; detail pages use a consistent showcase width. The header omits repeated name branding, tracks the same active section as the TOC and browser title, and hides during sustained downward scrolling. The first downward exploration fades content in once at its settled position; previous sections remain static.

홈페이지 Uses는 기본 접힘 상태이며 여섯 분류의 대표 기술 25개와 전체 목록 링크를 펼친 뒤 보여준다. 전체 `/uses` 및 `/en/uses` 페이지는 승인된 13개 분류, 91개 항목으로 구성한다. 분류별 대표 58개는 바로 표시하고 추가 33개는 각 분류의 독립 펼침으로 확인한다. 아이콘은 검증된 로컬 SVG 또는 의미 아이콘이며 `content/technology-icons.json`에서 출처와 매핑을 관리한다. 관리자는 분류·항목·대표 여부·순서·등록 아이콘을 편집한다. 행사 기록에는 소유자가 확인한 AI TECH+ 2025 광주 부스 운영을 포함한다. 행사 본문은 연도별 같은 왼쪽 기준선에 정렬하며 연관 프로젝트의 로고·이름·화살표는 오른쪽의 하나의 링크에 묶는다. 광주 직업교육박람회와 AI·SW체험축전의 역할은 운영 도우미다.
