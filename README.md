# FORM & ROOM 프론트엔드

남성 의류·가구 AI 쇼핑몰의 React 프론트엔드. 디자인은 `FORM-ROOM_미리보기.html` 샘플을 그대로 옮겼다.

## 실행

```
npm install
npm run dev      # http://localhost:5173
npm run build
```

- `/api`, `/oauth2`, `/login/oauth2` 요청은 Vite가 `http://localhost:8080`(Spring Boot)으로 프록시한다.
- 백엔드 없이 화면만 볼 때는 로그인 화면의 **개발용 샘플 로그인** 버튼을 쓴다(개발 모드에서만 보임).

## 구조

| 경로 | 내용 |
| --- | --- |
| `src/api/client.js` | fetch 공통 함수 `api.get/post/put/patch/delete`: 세션 쿠키(`credentials: 'include'`), `XSRF-TOKEN` → `X-XSRF-TOKEN`, 204는 `null`, 오류는 `ApiError { status, code, message, errors }` |
| `src/api/auth.js` | 로그인 상태·로그아웃·가입 API |
| `src/auth/AuthContext.jsx` | 로그인 상태(`/api/auth/me`), 소셜 로그인 후 원래 화면으로 복귀 |
| `src/auth/guards.jsx` | 회원 전용·관리자 전용 라우트 |
| `src/components/` | 헤더·푸터 레이아웃, 버튼 등 공통 UI, 상품 카드 |
| `src/pages/` | 화면. 아직 안 만든 화면은 `Placeholder`(화면 ID·기능 ID 표시) |
| `src/data/sampleProducts.js` | API 연결 전 샘플 상품 |
| `src/styles/global.css` | 샘플 HTML의 CSS |

화면 ID(S-01, C-02 …)는 「화면 순서도」, 기능 ID(F-PRD-07 …)는 「기능명세서」 기준이며 `src/App.jsx`에 라우트별로 적혀 있다.
