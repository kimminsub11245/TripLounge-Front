# 프론트 데이터 흐름

현재 홈·일기목록·검색은 `features/lounge/FeedScreens.tsx`에서 `store.tsx`의 게시글 상태를 읽는다. 이전 `DiaryList`, `DiaryCard`, `demo-feed`, `useDiaryFeed`는 실제 화면에서 사용하지 않아 제거했다.

- 인증: `features/auth/session.ts`
- 게시글 조회·작성·수정·삭제와 사진 업로드: `features/lounge/post-api.ts`
- 서버 응답 변환: `features/diary/post-model.ts`
- 비로그인 공유 조회: `features/share/share-api.ts`
- 사진 GPS·시간 해석: `features/lounge/photo-metadata.ts`
- 기존 `/uploads/` 사진 주소 호환: `features/lounge/photo-uri.ts`

`store.tsx`는 실행 중인 화면 상태이며 DB가 아니다. 목록 전체를 서버에서 불러오는 기능과 좋아요·댓글·메이트의 실제 서버 연동 여부는 별도로 확인해야 한다.
