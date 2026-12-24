# FORM & ROOM 프론트엔드

남성용 AI 라이프스타일 쇼핑몰(의류·가구, AI 자연어 검색, 가상 피팅·배치)의 React(Vite) 화면.
백엔드(Spring Boot)는 [LifeStyle-backend](https://github.com/droidgaszxcb/LifeStyle-backend) 저장소에 있다. DB 테이블과 더미 데이터 SQL은 이 저장소의 [`database/`](database/README.md)에 있다.

## 실행 방법

**백엔드와 DB 없이도 샘플 데이터로 화면을 볼 수 있다.** (AI가 사진을 새로 만드는 기능은 백엔드가 있어야 한다) Docker, Spring Boot, `.env`가 없어도 된다.

### 1. 준비

[Node.js](https://nodejs.org) 22.12 이상을 설치한다. 터미널에서 버전을 확인한다.

```powershell
node -v
```

### 2. 받기

```powershell
git clone -b develop https://github.com/hyeongjun123/LifeStyle-frontend.git
cd LifeStyle-frontend
```

Git이 없으면 GitHub 페이지에서 **Code → Download ZIP**으로 받아 압축을 풀고, `package.json`이 있는 폴더에서 터미널을 연다.

### 3. 실행

```powershell
npm ci
npm run dev
```

브라우저에서 http://localhost:5173 을 연다. 끌 때는 터미널에서 `Ctrl + C`를 누른다.

`npm ci`는 `package-lock.json`에 적힌 버전 그대로 라이브러리를 설치한다. 처음 한 번과 `package-lock.json`이 바뀌었을 때만 하면 된다.

### 4. 로그인이 필요한 화면 보기

로그인 화면 아래의 버튼을 쓴다 (개발 서버에서만 보임).

- **샘플 회원으로 로그인**: 장바구니, 주문, 마이페이지, AI 검색, 가상 피팅, 가구 배치
- **샘플 관리자로 로그인**: 헤더의 "관리자 페이지"

새로고침하면 샘플 로그인과 바꾼 내용이 처음 상태로 돌아간다.

### 최신 내용 받기

```powershell
git pull
npm ci
```

실행 중인 개발 서버는 먼저 `Ctrl + C`로 끈다.

### 라이브러리를 추가할 때

`npm install 이름`을 실행하고, 바뀐 `package.json`과 `package-lock.json`을 함께 커밋한다.

### 테스트

금액 계산, 입력 검사, API 응답 변환 같은 함수는 Vitest로 확인한다. 백엔드를 켜지 않아도 된다.

```powershell
npm run test:run
```

한 번 확인하고 끝난다. `npm test`는 켜 둔 동안 파일을 저장할 때마다 다시 확인한다 (`q`로 종료).
테스트 파일은 확인할 파일 옆에 `이름.test.js`로 만든다 (예: `src/utils/profileRules.test.js`).

### 잘 안 될 때

| 증상 | 이유와 방법 |
| --- | --- |
| 터미널에 `http proxy error: /api/...` | 백엔드가 꺼져 있다는 뜻. 화면은 샘플로 그대로 볼 수 있다 |
| 상품 목록에 샘플이라는 안내 | 위와 같다. 정상이다 |
| PowerShell에서 "스크립트를 실행할 수 없으므로" 오류 | 명령 프롬프트(cmd)에서 실행하거나 `npm` 대신 `npm.cmd`를 쓴다 |
| 5173이 아닌 다른 주소가 나옴 | 5173을 이미 쓰고 있다는 뜻. 터미널에 나온 주소로 연다 |

## 백엔드와 연결하기

LifeStyle-backend 저장소의 안내대로 DB와 백엔드(포트 8080)를 먼저 켠 뒤 `npm run dev`를 실행한다.
새로 추가된 더미 상품(225개)을 보려면 [`database/README.md`](database/README.md)의 순서대로 DB를 다시 넣는다.
`/api`, `/oauth2`, `/login/oauth2`, `/images` 요청은 `http://localhost:8080`으로 넘어간다 (`vite.config.js`).

소셜 로그인은 끝난 뒤 `http://localhost:5173`으로 돌아온다. 아래 주소가 각 콘솔에 등록되어 있어야 한다.

- 구글 콘솔의 **승인된 리디렉션 URI**: `http://localhost:5173/login/oauth2/code/google`
- 카카오 콘솔의 **Redirect URI**: `http://localhost:5173/login/oauth2/code/kakao`

가구 배치의 "사진으로 방 만들기"는 AI 서버(포트 8000)도 켜져 있어야 한다. 방 크기로 만드는 3D 방은 AI 서버 없이 쓸 수 있다.

> 쇼핑 화면(상품·리뷰·찜·장바구니·주문·회원), AI 화면(AI 검색·가상 피팅·가구 배치), 관리자 화면(대시보드·상품·회원·주문·태그·AI 데이터·AI 운영 설정)이 모두 실제 API에 연결돼 있다. 결제는 모의 결제다. 샘플 데이터는 샘플 로그인을 쓰거나, 백엔드가 꺼진 채로 상품 화면을 열 때만 나온다.

## 폴더 구조

| 경로 | 내용 |
| --- | --- |
| `src/App.jsx` | 주소와 화면 연결. 화면 ID(S-01, C-02 …)는 화면 순서도, 기능 ID(F-PRD-07 …)는 기능명세서 기준 |
| `src/pages/<업무>/` | 화면. 이름은 `Page`로 끝나고 default export (예: `pages/product/ProductDetailPage.jsx`) |
| `src/components/<업무>/` | 화면 안의 부품. 한 화면에서만 써도 여기에 두고 named export (예: `components/product/ProductCard.jsx`). 헤더·버튼처럼 여러 업무에서 쓰는 것은 `common` |
| `src/hooks/` | 화면에서 쓰는 훅 (`useRequest`, `usePageTitle`, `useScrollPosition`) |
| `src/routes/` | 회원·관리자 전용 화면 막기 |
| `src/api/` | 백엔드 요청. 업무별로 `productApi.js`처럼 나누고, `client.js`가 세션 쿠키, CSRF, 오류를 공통으로 처리 |
| `src/auth/` | 로그인 상태 |
| `src/cart/` | 장바구니 상태. 실제 회원은 서버 장바구니, 샘플 로그인은 샘플 장바구니를 쓴다 |
| `src/data/` | 샘플 로그인과 백엔드가 꺼졌을 때 쓰는 샘플 데이터. 가상 피팅 옷 종류는 `fittingSlots.js` |
| `src/utils/` | 금액·날짜 표시, 입력 검사 등 공통 함수 |
| `src/styles/global.css` | 전체 스타일 |
| `sample-images/` | 개발용 샘플 상품 사진. `database/dummy/dummy.sql`의 상품과 짝이 맞고 배포 파일에는 들어가지 않는다 |
| `database/` | DB 삭제·테이블 생성·더미 데이터 SQL과 실행 방법 |

## 코드 확인

```powershell
npm run lint
npm run build
```
