# Uses 아이콘 출처와 사용 기준

`content/technology-icons.json`은 공개 Uses의 아이콘 카탈로그입니다. 각 항목의 로컬 SVG 경로, 고정된 원본 URL, 출처, 라이선스 정보, 해당 아이콘을 쓰는 기술과 매핑 방식(`exact`, `parent`, `fallback`)을 기록합니다. SVG는 `public/images/technologies/`에서 제공하며 방문자의 브라우저는 아이콘 CDN에 접속하지 않습니다.

- [Devicon](https://github.com/devicons/devicon): 저장소의 SVG 파일을 고정 커밋에서 가져왔습니다. 컬렉션은 MIT 라이선스입니다. 개별 로고와 상표에 대한 권리는 각 소유자에게 있습니다.
- [Simple Icons](https://github.com/simple-icons/simple-icons): 저장소의 SVG 파일을 고정 커밋에서 가져왔습니다. 컬렉션은 CC0이며, [고지](https://github.com/simple-icons/simple-icons/blob/develop/DISCLAIMER.md)대로 개별 로고의 상표·사용 조건은 별도로 적용될 수 있습니다.
- `fallback`은 저장소의 `Icon` 구성 요소가 제공하는 선 아이콘입니다. SQL, OAuth 2.0, SSH, Webhooks처럼 특정 브랜드 표시가 부적절한 개념에 사용합니다.

`parent`는 별도 로고가 없거나 적절하지 않은 하위 제품에 검증 가능한 상위 브랜드를 사용하는 경우입니다. 예를 들어 GitHub API에는 GitHub, Docker Compose에는 Docker, Git Worktree에는 Git을 사용합니다. 이는 각 기술에 독자적인 공식 로고가 존재한다는 뜻이 아닙니다. 로고와 명칭은 해당 제품을 설명하기 위해서만 사용합니다.

프로젝트 상세 기술 스택도 같은 카탈로그의 `usedBy` 기술명 매핑을 사용합니다. 프로젝트 전용 React, Flutter, Swift 등의 로고는 로컬 파일로 추가했으며 개인 Uses 91개 항목의 구성은 바꾸지 않습니다. App Store 버튼의 Apple 아이콘은 Devicon 고정 커밋의 `apple/apple-original.svg`(MIT 컬렉션), Google Play 아이콘은 Simple Icons 고정 커밋의 `icons/googleplay.svg`(CC0 컬렉션)에서 가져왔습니다. 두 서비스의 상표권은 각 소유자에게 있습니다. 고정 원본 URL은 `content/technology-icons.json`에 기록합니다. 웹 서비스 버튼의 지구본은 저장소의 선 아이콘입니다.

관리자는 등록된 아이콘 ID만 선택할 수 있습니다. 새 SVG를 추가할 때는 출처·라이선스와 해당 기술의 매핑을 카탈로그에 기록하고, SVG의 스크립트·이벤트 속성·외부 참조 여부를 검사해야 합니다. 아이콘은 장식 요소로 처리하며 기술명 자체를 항상 텍스트로 표시합니다.
