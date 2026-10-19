# 프론트 API 연결

2026-10-19 기준. 이번 작업은 `/Users/desktop/Desktop/TripLounge-Front` 안에서만 수행했다.
읽은 백엔드는 `/Users/desktop/Desktop/TripLounge-Backend/TripLounge-Backend`의 `feature/post` (`3603f1c`)이며, 백엔드 코드·설정·DB는 변경하지 않았다.

## 파일 역할

| 파일 | 역할 |
|---|---|
| `src/features/auth/session.ts` | 웹 로그인 시작, 인증 코드 교환, 세션 갱신, 로그아웃, Bearer 인증 요청 |
| `src/features/auth/screens/LoginScreen.tsx` | 로그인 버튼과 오류 표시. 서버 설정이 활성화된 경우에만 Apple 버튼 표시 |
| `src/app/auth/callback.tsx` | 로그인 복귀 주소. code를 서버로 보내고 홈으로 이동 |
| `src/features/lounge/post-api.ts` | 게시글 요청·응답 변환, 사진 multipart 업로드, 작성·상세·수정·삭제 |
| `src/features/lounge/store.tsx` | 조회·작성한 게시글과 프로필을 화면에 반영. 계정 변경 시 초기화 |
| `src/features/lounge/DiaryScreens.tsx` | 발행 후 저장된 ID의 상세 화면으로 이동해 서버에서 다시 조회 |
| `src/features/lounge/FeedScreens.tsx` | 이번 실행 중 작성하거나 열어본 일기를 표시. 전체 목록으로 오인하지 않도록 안내 |

별도 API 클래스나 상태 관리 라이브러리를 추가하지 않았다. 기존 화면 구조와 fetch를 사용한다.

## 실제 요청 흐름

웹 로그인: `GET /auth/oauth/:provider` → 제공자 인증 → `/auth/callback` → `POST /auth/web/session`.
세션 갱신은 `POST /auth/web/session/refresh`, 로그아웃은 `POST /auth/web/logout`이다.
접근 토큰은 메모리에만 두며 갱신 토큰은 백엔드 HttpOnly 쿠키가 관리한다. 인증 만료 시 갱신하고 한 번 재시도한다.

사진 선택 → `POST /posts/images` (multipart의 `image` 파일) → 반환된 imageUrl과 사진 주소·좌표를 `POST /posts`로 저장 → 반환된 ID로 `GET /posts/:id`.
수정은 `PATCH /posts/:id`, 삭제는 `DELETE /posts/:id`이다.
게시글 본문 서식은 content 문자열 안에 JSON으로 저장하며, 기존 일반 텍스트 본문도 읽는다. API에 보내는 날짜는 YYYY-MM-DD, 공개 범위는 서버 enum을 사용한다.

## 아직 연결하지 않은 기능

- 모바일 로그인: 현재 백엔드의 쿠키 기반 OAuth와 앱 복귀 흐름은 추가 확인이 필요하다. 존재하지 않는 `/auth/mobile/*` 호출을 제거했으며 앱에서는 웹 이용 안내를 표시한다. 네이티브 로그인 완료로 주장하지 않는다.
- 전체 게시글 목록: 현재 브랜치에는 `GET /posts`가 없다. 호출을 제거했다. 홈은 이번 실행 중 작성·조회한 게시글만 보여주며 새로고침 후 전체 일기를 복원하지 않는다. 기존 게시글 상세 URL로는 조회할 수 있다.
- 좋아요·댓글·메이트·프로필 편집은 이번 API 연결 범위에 포함하지 않는다. 해당 화면의 기존 임시 상태 기능은 서버에 저장되지 않는다.
- 장소 검색과 지도는 아직 기존 `EXPO_PUBLIC_API_URL`의 `/places`, `/places/reverse`, `/map`에 의존한다. 새 백엔드에는 이 경로가 없다. 이번 작업으로 카카오 지도 연동이 완성되는 것은 아니다.
- 친구공개·동행공개 enum을 보내는 것과 실제 공유 권한 구현은 별개다. 메이트 이름을 임의의 사용자 UUID로 보내지 않는다.

## 실행에 필요한 정보

프론트 `.env.local`의 `EXPO_PUBLIC_BACKEND_URL`에 팀이 제공한 API 주소를 넣고 Expo를 재시작한다. 현재 값 localhost:3000은 맥에서 로컬 백엔드를 실행하는 경우에만 유효하다. 이번 작업에서 백엔드를 실행하거나 설정하지 않았다.

웹 프론트 주소는 팀 서버의 CLIENT_ORIGIN 및 OAuth 리다이렉트 설정과 맞아야 한다. 웹 쿠키 인증 때문에 프론트와 API의 같은 사이트 도메인 구성도 팀과 확인해야 한다.

```bash
cd /Users/desktop/Desktop/TripLounge-Front
npx expo start --web
```

서버 주소·Supabase·소셜 제공자·Storage 설정이 준비되면 웹 로그인 → 사진 없는 글 작성 → 상세 재조회 → 수정·삭제 → 사진 첨부 순으로 실제 동작을 확인한다. 이미지 업로드 성공 여부는 팀 Storage 정책에도 의존한다.

## 검증

```bash
npx tsc --noEmit
npx expo lint
node --test scripts/test-auth-api.cjs scripts/test-post-api.cjs
```

테스트는 대체 서버 응답으로 경로·요청 형식·토큰 갱신·게시글 변환을 확인한다. 실제 계정 로그인이나 Supabase 저장 성공을 의미하지 않는다.
