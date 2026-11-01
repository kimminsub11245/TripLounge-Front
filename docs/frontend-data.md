# 프론트 데이터 흐름

홈·일기목록은 `features/lounge/FeedScreens.tsx`에서 서버 목록 API를 호출한다. 홈은 `GET /posts?scope=ALL`, 내 일기는 `GET /posts?scope=ME`를 사용하고 20개씩 추가 조회한다. 로그인 계정 변경 및 화면 복귀 시 다시 조회하며, 이전 계정의 지연 응답은 반영하지 않는다. 검색은 현재 메모리에 불러온 게시글을 대상으로 한다. 이전 `DiaryList`, `DiaryCard`, `demo-feed`, `useDiaryFeed`는 실제 화면에서 사용하지 않아 제거했다.

- 인증: `features/auth/session.ts`
- 게시글 조회·작성·수정·삭제와 사진 업로드: `features/lounge/post-api.ts`
- 서버 응답 변환: `features/diary/post-model.ts`
- 비로그인 공유 조회: `features/share/share-api.ts`
- 사진 GPS·시간 해석: `features/lounge/photo-metadata.ts`
- 기존 `/uploads/` 사진 주소 호환: `features/lounge/photo-uri.ts`

`store.tsx`는 실행 중인 화면 상태이며 DB가 아니다. 목록 카드 응답은 제목·미리보기 사진 중심이며, 글을 열면 기존 상세 API로 본문·일차·사진 위치를 다시 조회한다. 목록 조회 실패는 빈 목록으로 처리하지 않고 오류와 재시도 버튼을 표시한다. 좋아요·댓글·메이트의 실제 서버 연동 여부는 별도로 확인해야 한다.

## 본문 편집과 저장

`features/diary/DiaryEditor.web.tsx`는 iframe, `DiaryEditor.tsx`는 앱 WebView로 같은 `editor-html.ts` 편집기를 연다. 선택한 글자에 굵기·색·크기·형광펜을 적용하고 커서 위치에 사진을 삽입한다. 선택 영역이 없으면 커서 뒤에 새로 입력할 글자에 서식을 적용하며, 앞서 입력한 글자는 유지한다. 입력 전에 여러 서식을 조합할 수 있고, 굵게·형광펜을 끄는 것도 이후 입력부터 적용한다. 크기는 12~32px 슬라이더, 색상은 팔레트에서 고른다.

`Day.blocks`는 글 문단과 사진의 순서를 담는다. 문단은 서식별 `runs`로 나누고, 사진 블록은 사진 참조를 가진다. `body`는 기존 제목/본문 검사와 검색을 위한 평문이다. 사진 위치·시간은 기존 `photoDetails`를 유지한다.

발행 시 `post-api.ts`가 로컬 사진 참조를 업로드된 URL로 바꾼 뒤 기존 `post_days.content`에 `format: triplounge`, `version: 2`, `blocks`를 포함한 JSON 문자열을 보낸다. 서버 API와 DB 스키마는 바꾸지 않는다. `post-model.ts`가 다시 읽고, 앱 상세·공유 웹의 `DiaryContent.tsx`가 같은 순서와 서식으로 렌더링한다. 과거 평문/전체 서식 데이터도 읽을 수 있다. 서버에서 받은 HTML을 실행하지 않는다.

웹 편집기의 선택 영역 서식은 브라우저 편집 명령을 사용한다. Safari에서 선택 영역과 사진 중간 삽입을 확인했으며, 실제 iOS/Android의 키보드·사진 선택은 기기 검증이 필요하다.

2026-11-01 실제 연결 확인: 프론트 목록 요청은 서버까지 전달됐으나 통합 Supabase가 `public.list_feed(p_limit, p_offset, p_query, p_scope, p_sort)`를 찾지 못해 `PGRST202`를 반환했다. 백엔드는 이를 `데이터 처리에 실패했습니다`로 반환한다. 담당자의 DB 함수 설정 확인이 필요하며 프론트 작업에서 백엔드·DB는 변경하지 않았다. 실제 재로그인 후 저장 목록 표시 성공은 함수 준비 후 확인해야 한다.

## SDK 58과 앱 로그인

Expo SDK 58을 사용한다. 다른 컴퓨터에서 받은 뒤 `npm ci`로 잠금 파일의 버전을 설치한다. SDK 58의 Slot 자식에는 스타일 배열을 전달하지 않으며, 웹 안전 여백은 `components/safe-area.web.tsx`에서 CSS `env(safe-area-inset-*)`로 처리한다.

웹 인증은 기존 `/auth/web/*` 흐름을 유지한다. 앱은 `/auth/oauth/:provider`에서 받은 PKCE 인증 쿠키를 보관하고 인증 브라우저를 연 뒤, 복귀한 코드와 쿠키를 `/auth/sessions`에 전달한다. 갱신 토큰은 SecureStore에 저장하고 `/auth/sessions/refresh`로 갱신한다. 로그아웃은 `DELETE /auth/sessions/current`를 호출한다.

앱에서는 `.env.local`의 `EXPO_PUBLIC_NATIVE_BACKEND_URL`에 휴대폰에서 접속 가능한 서버 주소가 필요하다. 컴퓨터의 `localhost`는 휴대폰에서 같은 서버를 가리키지 않는다. 웹용 `EXPO_PUBLIC_BACKEND_URL`은 별도로 유지할 수 있다. 실제 `.env.local`은 Git에 올리지 않는다.

Supabase Redirect URLs에는 설치 앱의 `triploungefront://auth/callback`을 등록해야 한다. 개발 중 로그인 버튼을 누르면 현재 복귀 주소를 터미널에 출력한다. Expo Go 주소는 실행 환경과 터널에 따라 달라지며, Expo 공식 문서는 OAuth 검증에 개발 빌드를 권장한다. 앱 로그인·갱신·로그아웃의 API 흐름은 모의 응답 테스트를 통과했지만 실제 기기 로그인 완료 검증은 서버 주소와 Redirect URLs 설정 후 진행해야 한다. 백엔드 소스와 DB는 변경하지 않았다.
