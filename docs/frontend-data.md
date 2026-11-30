# 프론트 데이터 흐름

홈·일기목록은 `features/lounge/FeedScreens.tsx`에서 서버 목록 API를 호출한다. 홈은 `GET /posts?scope=ALL`, 내 일기는 `GET /posts?scope=ME`를 사용하고 20개씩 추가 조회한다. 로그인 계정 변경 및 화면 복귀 시 다시 조회하며, 이전 계정의 지연 응답은 반영하지 않는다. 검색은 목록 API의 q 파라미터로 서버 전체 게시글을 조회한다. 이전 `DiaryList`, `DiaryCard`, `demo-feed`, `useDiaryFeed`는 실제 화면에서 사용하지 않아 제거했다.

- 인증: `features/auth/session.ts`
- 게시글 조회·작성·수정·삭제와 사진 업로드: `features/lounge/post-api.ts`
- 서버 응답 변환: `features/diary/post-model.ts`
- 비로그인 공유 조회: `features/share/share-api.ts`
- 사진 GPS·시간 해석: `features/lounge/photo-metadata.ts`
- Android 원본 메타데이터 재조회: `features/lounge/photo-library.ts`
- 기존 `/uploads/` 사진 주소 호환: `features/lounge/photo-uri.ts`

`store.tsx`는 실행 중인 화면 상태이며 DB가 아니다. 목록 카드 응답은 제목·미리보기 사진 중심이며, 글을 열면 기존 상세 API로 본문·일차·사진 위치를 다시 조회한다. 목록 조회 실패는 빈 목록으로 처리하지 않고 오류와 재시도 버튼을 표시한다. 좋아요·댓글·메이트는 아래 API를 통해 서버와 연동하며 실제 DB 동작은 별도 통합 검증이 필요하다.

Android 사진 선택 결과에 원본 asset ID가 없으면, 사진 접근 권한 안에서 파일명과 픽셀 크기가 일치하는 원본의 메타데이터를 조회한다. 가로·세로 회전은 허용하되, 후보가 여러 개면 좌표를 추측하지 않는다. 조회는 사진 파일 전체가 아니라 가벼운 목록 메타데이터를 페이지당 100개, 최대 5,000개까지 읽고 선택한 원본 하나의 EXIF를 조회한다. 실패 안내는 원본 없음·중복·접근 실패로 구분한다. iOS는 기존 EXIF 경로를 유지한다. 지도에서 탭한 좌표는 주소 조회 전에 즉시 핀으로 표시하고 선택할 수 있으며, 주소 조회와 검색은 8초 후 지연 안내로 마친다. 모의 검증은 실제 Galaxy·iPhone 재검증을 대체하지 않는다.

사진 편집 화면은 사진 순번 대신 원본 참조와 일차로 저장 대상을 고정한다. 작성 세션마다 편집기 키를 새로 만들고, 화면이 가려진 편집기의 변경 메시지와 이전 작성 세션의 업로드 응답을 무시한다. 편집기 메시지는 이미 삭제된 사진을 다시 추가하지 못하며, 아직 편집기에 전달되지 않은 새 사진도 지우지 못한다. 사진 삭제는 사진 목록·블록·위치 정보를 함께 제거한다. 서버 재전송 시 촬영 시간은 UTC ISO 문자열로 정규화하고 null·유효하지 않은 시간은 제외한다. 로컬 Backend의 실제 create/update 스키마를 읽기 전용으로 대조하여 offset 시간과 null의 거절, 정규화한 요청의 허용을 확인했다. 운영 서버 저장과 실기기 위치 유지 여부는 별도 검증이 필요하다.

GPS 없는 사진에 수동 핀을 선택한 뒤 주소 조회가 완료되는 경우, 지도는 확인된 주소를 앱에 전달한다. PhotoInfo는 수동 선택 이후라도 현재 좌표와 일치하고 기존 주소·장소가 비어 있으면 이 응답을 표시·저장한다. 다른 좌표의 늦은 응답과 이미 선택한 명시적 주소는 덮어쓰지 않는다. 이 경로는 수정 전 실패하는 회귀 테스트로 재현했다. 지도 HTML은 웹 배포 대상이므로 설치 앱 코드 변경과 함께 프론트 웹 배포에도 반영해야 한다.

Android 수동 위치 선택 메시지의 직접 차단 원인도 확인했다. 설치된 react-native-webview 14.0.1의 `RNCWebView.createRNCWebViewBridge`는 WEB_MESSAGE_LISTENER 경로에서 `sourceOrigin.toString()`을 메시지 URL로 전달한다. 기존 DiaryMap은 이 도메인 주소를 `/naver-map.html` 경로와 비교하여 위치 선택·주소 응답을 모두 버렸다. `isMapMessageSource`가 동일 origin의 도메인 형식과 정확한 지도 페이지 형식을 모두 허용하도록 수정했다. 다른 origin·다른 페이지·잘못된 URL은 거절한다. 실제 DiaryMap onMessage 콜백에 Android origin-only 메시지를 넣는 회귀 테스트가 수정 전 실패, 수정 후 통과했다. 이 변경은 앱 번들 수정이므로 웹 배포만으로는 기존 APK에 반영되지 않는다.

작성일은 API의 `created_at`(`createdAt` 응답도 호환)을 `Post.createdAt`으로 옮겨 홈·일기 목록 카드와 공통 상세 본문에 표시한다. 여행 날짜와 별개이며 기기 현지 시각으로 날짜와 시·분을 표시한다. 값이 없거나 잘못된 경우 ‘작성일 정보 없음’으로 표시하며 여행 날짜나 현재 시각으로 대체하지 않는다. 공개 공유 조회 `/shared/posts/22` 응답의 `created_at` 존재를 확인했다. 인증 목록·상세 응답의 실제 필드 제공 여부는 앱 연동 시 별도로 확인한다.

공유 링크 복사 알림은 `components/toast.tsx`의 화면 하단 오버레이로 표시한다. 본문 높이나 스크롤 위치를 바꾸지 않고 약 2.4초 후 서서히 사라진다. 연속 호출 시 기존 애니메이션을 정리하고 새 알림을 표시한다. 클립보드 복사가 실패한 경우에만 직접 복사할 링크를 기존 버튼 아래에 표시한다.

## 본문 편집과 저장

`features/diary/DiaryEditor.web.tsx`는 iframe, `DiaryEditor.tsx`는 앱 WebView로 같은 `editor-html.ts` 편집기를 연다. 선택한 글자에 굵기·색·크기·형광펜을 적용하고 커서 위치에 사진을 삽입한다. 선택 영역이 없으면 커서 뒤에 새로 입력할 글자에 서식을 적용하며, 앞서 입력한 글자는 유지한다. 입력 전에 여러 서식을 조합할 수 있고, 굵게·형광펜을 끄는 것도 이후 입력부터 적용한다. 크기는 12~32px 슬라이더, 색상은 팔레트에서 고른다.

`Day.blocks`는 글 문단과 사진의 순서를 담는다. 문단은 서식별 `runs`로 나누고, 사진 블록은 사진 참조를 가진다. `body`는 기존 제목/본문 검사와 검색을 위한 평문이다. 사진 위치·시간은 기존 `photoDetails`를 유지한다.

발행 시 `post-api.ts`가 로컬 사진 참조를 업로드된 URL로 바꾼 뒤 기존 `post_days.content`에 `format: triplounge`, `version: 2`, `blocks`를 포함한 JSON 문자열을 보낸다. 서버 API와 DB 스키마는 바꾸지 않는다. `post-model.ts`가 다시 읽고, 앱 상세·공유 웹의 `DiaryContent.tsx`가 같은 순서와 서식으로 렌더링한다. 과거 평문/전체 서식 데이터도 읽을 수 있다. 서버에서 받은 HTML을 실행하지 않는다.

웹 편집기의 선택 영역 서식은 브라우저 편집 명령을 사용한다. Safari에서 선택 영역과 사진 중간 삽입을 확인했으며, 실제 iOS/Android의 키보드·사진 선택은 기기 검증이 필요하다.

커서만 있는 상태에서 서식을 바꾸면 다음 입력용 span에 크기·색·굵기를 직접 지정한다. 한글 조합 중에는 DOM을 바꾸지 않고 조합 종료와 최종 입력 이벤트가 지난 뒤 적용한다. 입력용 보이지 않는 표식은 입력 도중 지우지 않고 저장용 본문을 읽을 때만 제외한다. 도구 영역은 접기·펼치기와 키보드 내리기를 지원하며, 옵션을 적용하거나 본문을 누르면 옵션 패널을 닫는다. 키보드 표시 중에는 하단 안전 여백을 추가하지 않으며 iOS WebView의 기본 입력 보조 바를 숨긴다. DOM 모의 검증과 실제 기기 한글 키보드 검증은 구분한다.

편집기는 바깥 WebView의 스크롤·바운스·자동 inset을 끄고 HTML 본문을 고정 grid로 구성한다. 네이티브 onLayout 높이를 HTML에 전달해 키보드로 화면이 줄어도 도구 바가 본문과 함께 움직이지 않게 한다. 스크롤은 내부 `#editor`에서 처리한다.

2026-11-01 실제 연결 확인: 프론트 목록 요청은 서버까지 전달됐으나 통합 Supabase가 `public.list_feed(p_limit, p_offset, p_query, p_scope, p_sort)`를 찾지 못해 `PGRST202`를 반환했다. 백엔드는 이를 `데이터 처리에 실패했습니다`로 반환한다. 담당자의 DB 함수 설정 확인이 필요하며 프론트 작업에서 백엔드·DB는 변경하지 않았다. 실제 재로그인 후 저장 목록 표시 성공은 함수 준비 후 확인해야 한다.

## SDK 58과 앱 로그인

Expo SDK 58을 사용한다. 다른 컴퓨터에서 받은 뒤 `npm ci`로 잠금 파일의 버전을 설치한다. SDK 58의 Slot 자식에는 스타일 배열을 전달하지 않으며, 웹 안전 여백은 `components/safe-area.web.tsx`에서 CSS `env(safe-area-inset-*)`로 처리한다.

웹 인증은 기존 `/auth/web/*` 흐름을 유지한다. 앱은 `/auth/oauth/:provider`에서 받은 PKCE 인증 쿠키를 보관하고 인증 브라우저를 연 뒤, 복귀한 코드와 쿠키를 `/auth/sessions`에 전달한다. 갱신 토큰은 SecureStore에 저장하고 `/auth/sessions/refresh`로 갱신한다. 로그아웃은 `DELETE /auth/sessions/current`를 호출한다.

앱에서는 `.env.local`의 `EXPO_PUBLIC_NATIVE_BACKEND_URL`에 휴대폰에서 접속 가능한 서버 주소가 필요하다. 컴퓨터의 `localhost`는 휴대폰에서 같은 서버를 가리키지 않는다. 웹용 `EXPO_PUBLIC_BACKEND_URL`은 별도로 유지할 수 있다. 실제 `.env.local`은 Git에 올리지 않는다.

Supabase Redirect URLs에는 설치 앱의 `triploungefront://auth/callback`을 등록해야 한다. 개발 중 로그인 버튼을 누르면 현재 복귀 주소를 터미널에 출력한다. Expo Go 주소는 실행 환경과 터널에 따라 달라지며, Expo 공식 문서는 OAuth 검증에 개발 빌드를 권장한다. 앱 로그인·갱신·로그아웃의 API 흐름은 모의 응답 테스트를 통과했지만 실제 기기 로그인 완료 검증은 서버 주소와 Redirect URLs 설정 후 진행해야 한다. 백엔드 소스와 DB는 변경하지 않았다.

## 공유 웹 서버 연결

`/share/[id]`는 `EXPO_PUBLIC_SHARE_API_URL`의 `GET /shared/posts/:id`를 쿠키·로그인 토큰 없이 호출한다. 주소가 비어 있으면 기존 `EXPO_PUBLIC_BACKEND_URL`을 사용한다. 앱 로그인·작성·상세 조회의 서버 주소는 변경하지 않는다. 공유 링크 자체의 웹 주소는 `EXPO_PUBLIC_WEB_URL`이며 API 주소와 다르다.

공유 API는 develop에 추가한 조회 전용 경로를 사용한다. Render에서는 `EXPO_PUBLIC_SHARE_API_URL=https://triplounge-backtestserver.onrender.com`으로 설정하고 재배포한다. 통합 DB에 `005_shared_post_readonly.sql` 적용이 필요하다. 서버와 프론트 모두 PUBLIC 게시글만 반환·표시한다. 기존 앱 `/posts` 경로와 인증은 유지한다. 로컬 환경변수 변경 후 Expo를 재시작한다.

## 프로필·좋아요·알림 서버 연결 (2026-11-03)

최신 backend develop의 `GET /users/me`, `PATCH /users/me`, `POST /users/me/avatar`를 `features/lounge/profile-api.ts`에서 호출한다. 프로필 조회·저장 응답은 `avatar_url`, 수정 요청은 `avatarUrl`이다. 프론트 상태에는 `avatarUrl`로 변환한다. 프로필 사진은 5MB 이하 한 장을 multipart `image`로 업로드하며 이 API 자체가 DB의 사진 주소도 변경한다. 이후 닉네임·소개 저장이 실패해도 업로드된 사진은 반영된 상태이므로 화면에 저장된 URL을 유지하고 재시도 시 중복 업로드하지 않는다. 기본 이미지 복귀는 PATCH의 `avatarUrl: null`이다. 파일 삭제는 별도 API가 없어 프론트에서 수행하지 않는다.

게시글 작성자 사진은 응답의 `author.avatar_url`을 읽는다. 상세 GET이 작성자 정보를 반환하지 않는 경우 타인의 프사를 만들어내지 않고 기본 아이콘을 표시한다. 좋아요는 `PUT /posts/:id/likes/me`와 `DELETE /posts/:id/likes/me` 성공 후 화면을 갱신한다. 상세 조회의 `likeCount`·`likedByMe`도 반영한다.

`features/lounge/notification-api.ts`에서 `/notifications` 목록·페이지 조회, PATCH 읽음 처리, `/:id/target` 대상 확인을 호출한다. 홈·설정 등의 헤더가 있는 화면 복귀 시 첫 페이지를 조회하며 알림 화면에서 추가 페이지를 읽는다. 읽지 않은 수와 헤더 점은 현재 불러온 알림 기준이며 푸시·실시간 구독은 없다. 서버 응답에 발신자 프로필이 없어 기본 아이콘과 알림 종류에 따른 문구를 표시한다. 대상이 없거나 조회 실패 시 오류를 표시한다. 친구 요청 알림은 메이트 요청 화면으로 이동하며 해당 화면에서 승인·거절 API를 호출한다.

검색은 `/posts`의 `q`로 서버 전체를 조회하고 결과를 추가로 불러온다. 홈·내 일기의 최신순은 LATEST 응답 순서를 유지하며 여행 시작일로 다시 정렬하지 않는다. 오래된순은 서버가 별도 정렬을 지원하지 않아 첫 조회의 total로 마지막 페이지를 구한 뒤 페이지와 페이지 안의 항목을 역순으로 읽는다. 이후 조회에서는 같은 total을 유지하고, 새로고침 또는 정렬 전환 시 다시 계산한다. 정렬 전환 시 이전 목록을 비우고 첫 페이지부터 조회한다. 이전·다음 게시글과 일차 개별 조회 API는 현재 UI에서 사용하지 않는다.

홈의 좋아요순은 전체 목록을 LATEST로 조회한 뒤 좋아요 수 내림차순으로 정렬한다. 동률은 기존 최신순을 유지한다. 페이지 조회는 최대 2개씩 병렬 실행하며, 정렬 전환이나 화면 이탈로 요청이 무효화되면 추가 페이지를 조회하지 않는다. 첫 조회 후 스크롤에서는 재조회하지 않고 새로고침·화면 복귀 시 다시 계산한다. 현재 인증 없이 배포 API의 좋아요 정렬 지원을 확인할 수 없어 기존 API만 사용했으며 Backend는 변경하지 않았다. 전체 목록을 비교하므로 게시글이 많을수록 최초 로딩 비용이 증가한다. 규모가 커지면 서버에서 좋아요 정렬과 페이지 처리를 제공해야 한다.

이 연결은 develop API 계약 기준이다. 배포 main에 아직 병합되지 않았으면 배포 서버에서는 동작하지 않는다. 11월 3일 작업에서는 친구·댓글·알림 설정 스위치·공유 웹을 제외했으며, 친구·댓글의 후속 연결은 아래와 같다. 백엔드 파일·SQL·DB는 수정하지 않았다. 실제 업로드·프로필 재로그인 유지·좋아요 재조회·다른 사용자 알림 발생은 팀 DB 설정과 로그인 계정으로 통합 검증해야 한다.

## 친구·댓글 연결 (2026-11-06)

로컬 backend develop `a0e369c` 기준으로 연결했다. 백엔드 소스·SQL·DB·환경변수는 변경하지 않았다.

- `features/lounge/friend-api.ts`: 친구 코드, 친구 목록, 받은/보낸 요청, 요청 전송·승인·거절·취소, 친구 삭제 API.
- `features/lounge/FriendScreens.tsx`: 메이트·친구 추가·요청 화면. 예시 코드와 로컬 승인 대신 서버 응답을 사용한다. 요청 목록은 추가 조회하며 작업 실패를 표시한다.
- `features/lounge/comment-api.ts`: 댓글·답글 목록과 작성·수정·삭제 API.
- `features/lounge/CommentsScreen.tsx`: 댓글과 답글 추가 조회, 본인 댓글 수정·삭제, 삭제된 부모 댓글 표시. 서버 저장 성공 후 목록과 게시글 댓글 수를 갱신한다.
- `features/lounge/store.tsx`: 실제 친구 목록을 공유하고 계정 전환 전 응답이 새 계정에 반영되지 않도록 한다.
- `features/lounge/DiaryScreens.tsx`: 여행 동행자 선택에 실제 친구 UUID를 사용한다. 이름이 같은 친구도 ID로 구별한다.
- `features/diary/post-model.ts`: 상세 응답의 `commentCount`를 화면 상태로 전달한다.

친구 코드는 서버 규격인 영문 대문자·숫자 7자리다. 친구 요청 응답의 `counterpart.nickname`과 `counterpart.avatar_url`을 받아 받은/보낸 요청 모두 상대 프로필을 표시한다. 사진이 없으면 기본 아이콘을 사용한다. 백엔드의 `friend_request_people.sql`이 통합 DB에 적용되어 `list_friend_requests` 함수가 있어야 조회된다. 승인된 친구 목록에는 서버의 닉네임과 사진을 사용한다. 별도 사용자 검색 API는 임의로 만들지 않았다.

알림 설정 스위치를 저장하는 API는 현재 없어 연결하지 않았다. 2026-11-07 backend develop에서 게시글 상세 중복 라우트가 제거됐다(PR #12). 프론트의 기존 상세 조회 경로는 유지하며 피드 상세 API의 작성자 정보를 받는다.

타입 검사, 린트, API 모의 응답 테스트 41개, 웹 export가 통과했다. 실제 로그인한 두 계정 간 친구 승인·삭제와 댓글·답글의 DB 저장/재조회는 이번 작업에서 실행하지 않았다. 배포 서버를 사용할 때는 해당 develop 기능이 배포 브랜치에 포함되어 있어야 한다.
