# TripLounge 프론트 구조

## 폴더 역할

```text
src/
├── app/                         Expo Router 경로와 레이아웃
│   ├── (tabs)/                  홈·일기목록·작성·메이트·설정
│   ├── diary/                   앱 일기 상세·작성·지도·댓글
│   └── share/[id].tsx           외부 공유 링크 진입점
├── features/
│   ├── auth/                    로그인 화면·인증 세션·인증 API 요청
│   ├── share/                   외부 독자용 공유 웹 기능
│   │   ├── SharedDiaryScreen.tsx  읽기 화면·일차 전환·설치 버튼
│   │   ├── share-api.ts           쿠키·토큰 없는 일기 상세 조회
│   │   └── CopyPostLink.tsx       앱 상세에서 공유 링크 복사
│   ├── diary/
│   │   ├── components/DiaryContent.tsx  앱·공유 웹 공통 본문과 일차 탭
│   │   └── post-model.ts         서버 응답을 일기 화면 데이터로 변환
│   ├── lounge/                  기존 앱 화면 구현·상태·공통 스타일·게시글 쓰기 API
│   └── home/, mate/, settings/  기존 화면 진입 컴포넌트
├── components/                  내비게이션 및 공용 UI
└── constants/                   테마·상수
```

`app`은 경로를 정의하고 화면 구현은 `features`에 둔다. 기존 home/diary/mate/settings 화면 일부는 lounge의 실제 구현을 내보내는 진입점이다. 이 문서에서는 실제 위치를 기록하며, 기존 앱 전체를 한꺼번에 이동하지 않는다.

## 앱과 공유 웹의 경계

앱 상세와 공유 웹은 DiaryContent와 post-model을 함께 사용한다. 공유 웹 API는 인증 세션 모듈을 가져오지 않는다. 공유 경로에서는 루트 레이아웃이 LoungeProvider를 사용하지 않으므로 로그인 복구도 실행하지 않는다. 하단 탭, 좋아요, 댓글, 다른 게시글 이동은 공유 화면에 없다.

공유 화면 너비는 최대 540px이고 모바일에서는 화면 너비에 맞는다. 로고·일차 탭·본문·설치 버튼은 하나의 세로 스크롤 안에 있다.

기존 타입과 스타일은 lounge/store 및 lounge/ui를 재사용한다. 공유 기능은 별도 앱이나 완전히 독립된 패키지가 아니라 같은 Expo 프로젝트의 독립 경로다.

## Git 작업 구분

공유 작업 브랜치: `feature/shared-diary-web`. main의 커밋은 변경하지 않았고, 아직 커밋·푸시는 하지 않았다. 브랜치 생성은 미커밋 변경을 자동으로 분리하거나 저장하지 않는다.

공유 기능 커밋에 함께 포함할 파일:

- src/app/share/, src/app/_layout.tsx
- src/features/share/
- src/features/diary/components/DiaryContent.tsx, src/features/diary/post-model.ts
- src/features/lounge/DiaryScreens.tsx, src/features/lounge/post-api.ts
- package.json, package-lock.json (클립보드 의존성)
- .env.example, scripts/test-post-api.cjs, API-CONNECTION.md, docs/FRONTEND-STRUCTURE.md

기존에 수정되어 있던 src/features/auth/screens/LoginScreen.tsx는 이번 공유 작업에서 수정하지 않았다. 공유 커밋에는 제외하고 별도 로그인 작업으로 검토한다. git add . 대신 위 파일만 선택해서 스테이징한다. 커밋 전후 git diff --cached로 범위를 확인한다.

## 설정 및 검증

EXPO_PUBLIC_BACKEND_URL은 API 서버, EXPO_PUBLIC_WEB_URL은 공유 사이트, EXPO_PUBLIC_APP_INSTALL_URL은 설치 안내 페이지 주소다. 로컬 키·주소는 .env.local에 두고 Git에 올리지 않는다. .expo의 공유 미리보기 데이터와 출력도 Git에서 제외된다.

```sh
npx tsc --noEmit
npx expo lint
node --test scripts/test-auth-api.cjs scripts/test-post-api.cjs
npx expo export --platform web
```

API 테스트는 대체 응답 기반이다. 실제 Supabase 연결 검증이나 배포 완료를 뜻하지 않는다. 서버 설정과 배포 rewrite는 API-CONNECTION.md를 참고한다.


## 네이버 지도

`features/maps/naver-map.ts`와 `public/naver-map.html`이 지도 설정/페이지를 담당한다. 기존 `lounge/DiaryMap`, `MapScreen`, `PhotoInfo`, `DiaryScreens`, `post-api`에서 호출한다. 사진 좌표를 시간순으로 정렬하는 `dayMapPoints`는 상세 지도와 공통 일기 본문에서 함께 사용한다. 공통 본문을 쓰는 공유 웹에도 하단 지도가 표시된다.

## 미사용 코드 정리

화면 경로(`src/app`)에서 시작하는 import/export 관계와 플랫폼별 파일을 확인해 참조되지 않는 이전 피드·샘플 테마·중복 설정 화면 코드를 제거했다. `mock-api.ts`의 사용하지 않는 더미 조회·저장·검색 함수는 제거하고, 호출 중인 사진 URL 변환만 `photo-uri.ts`에 남겼다. `DiaryScreens`, `FeedScreens`, `CommunityScreens`, `store`, `ui` 등 긴 소스는 JSX와 함수 단위로 줄을 나눴다.

앱 설정에서 참조하는 아이콘·스플래시 이미지와 별도 디자인 미리보기는 유지한다. 기능 폴더 이동과 Git 브랜치 재구성은 이번 정리 범위에 포함하지 않는다.
