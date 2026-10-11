# Trip Lounge 웹 디자인 시안

최신 배포 사이트의 HTML / CSS / JavaScript 원본입니다.
일기 노트형 화면, 친구 요청 수락, 댓글 알림, 내 게시글 삭제 미리보기가 포함되어 있습니다.

## 실행

프로젝트 루트의 VS Code 터미널에서:

```sh
python3 -m http.server 4173 --directory design-preview
```

http://localhost:4173 으로 접속하세요. 종료: Ctrl+C.

- index.html: 기본 화면 구조
- style.css: 디자인 스타일
- app.js: 화면 및 미리보기 동작
- assets/: 사진
- credits.html: 사진 출처

이 폴더는 독립 실행하는 웹 디자인 시안입니다. Expo 앱 화면에 이식된 것은 아닙니다. 실제 로그인·서버 저장·알림 전송은 연결하지 않았습니다.
