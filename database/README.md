# database

PostgreSQL 16 + pgvector 하나로 업무 데이터와 AI 벡터를 함께 관리한다 (2026-12-09 Oracle에서 통합).

| 파일 | 내용 |
|---|---|
| `schema.sql` | 전체 스키마: 시퀀스 30, 테이블 30, PK·UNIQUE·FK, 한글 주석, `vector` 확장과 `vector_store` |
| `drop.sql` | 전체 삭제 (`vector_store` 포함, CASCADE) |
| `changes/` | 스키마 변경 이력 SQL (개발규칙 79) |
| `dummy/dummy.sql` | 개발·테스트용 더미데이터 (한 트랜잭션: `BEGIN` ~ `COMMIT`) |
| `dummy/seed_reviews.sql` | 대표 상품 61개의 리뷰 399개와 그 주문 기록 217건. `dummy.sql` 다음에 실행하며, 여러 번 실행해도 한 번만 들어간다. 이미 쓰던 DB에는 이 파일만 실행해도 된다. 되돌리는 방법은 파일 맨 아래에 있다 |
| `dummy/uploads/` | (통합 폴더에만 있음. 프론트 저장소에서는 `sample-images/`) 더미 상품 이미지 (의류 122 · 가구 103, 상품마다 대표 1 · 상세 2)과 리뷰 이미지 60장(`reviews/`, AI로 만든 시연용). DB에는 `products/a001/main.jpg`처럼 이 폴더 기준 상대경로로 저장됨 |

## 새 더미 상품을 내 DB에 넣기

상품이 91개에서 225개(의류 122 · 가구 103)로 늘었다. 아래 순서로 **처음부터 다시** 넣는다.

1. `drop.sql`: 기존 테이블을 모두 삭제 (DB를 처음 만들었으면 생략)
2. `schema.sql`: 빈 테이블 생성
3. `dummy/dummy.sql`: 상품 225개, 회원 53명, 주문 143건, 리뷰 211개(사진 60장) 등 입력
4. `dummy/seed_reviews.sql`: 대표 상품의 리뷰 399개 추가

> **주의: 지금 DB에 있는 데이터는 모두 지워진다.**
> 더미 상품·회원·주문·리뷰·찜은 `dummy.sql`에 들어 있어서 다시 생긴다.
> 직접 만든 데이터(로그인 테스트로 생긴 회원, 직접 넣은 주문·장바구니, 관리자에서 등록한 상품)는 돌아오지 않는다.
> AI 벡터(`vector_store`)도 비워지므로 다시 임베딩해야 한다.

실행하기 전에 백엔드 서버를 끄고, 끝난 뒤 다시 켠다.

### DBeaver·pgAdmin에서

파일을 순서대로 열어 **스크립트 전체 실행**을 한다 (DBeaver는 `Alt + X`).

### 터미널에서

`database` 폴더가 있는 위치에서 한 줄씩 실행한다. 로컬 Docker(`compose.yaml`, 포트 15432)로 만든 DB 기준이다.

```powershell
docker cp database/. lifestyle-local-pgvector-1:/tmp/database
docker exec lifestyle-local-pgvector-1 psql -U lifestyle_vector -d lifestyle_vector -v ON_ERROR_STOP=1 -q -f /tmp/database/drop.sql
docker exec lifestyle-local-pgvector-1 psql -U lifestyle_vector -d lifestyle_vector -v ON_ERROR_STOP=1 -q -f /tmp/database/schema.sql
docker exec lifestyle-local-pgvector-1 psql -U lifestyle_vector -d lifestyle_vector -v ON_ERROR_STOP=1 -q -f /tmp/database/dummy/dummy.sql
docker exec lifestyle-local-pgvector-1 psql -U lifestyle_vector -d lifestyle_vector -v ON_ERROR_STOP=1 -q -f /tmp/database/dummy/seed_reviews.sql
```

### 확인

결과가 각각 225, 610이면 된다 (`seed_reviews.sql`을 넣지 않았으면 리뷰는 211).

```sql
SELECT COUNT(*) FROM tblProduct;
SELECT COUNT(*) FROM tblReview;
```

## 이미지

사진은 DB에 들어 있지 않고, DB에는 `products/a001/main.jpg` 같은 경로만 있다.

- **프론트 개발 서버(5173)로 볼 때**: 따로 할 일이 없다. 프론트 저장소의 `sample-images/`(통합 폴더에서는 `database/dummy/uploads/`)에서 바로 보여 준다.
- **백엔드(8080)가 직접 응답하게 할 때**: 위 폴더 안의 내용(`products/`, `reviews/`)을 `app.image.upload-dir`(기본 `C:/lifestyle/uploads/`) 폴더로 복사한다.

## Oracle에서 바꾼 점

- 타입: `NUMBER(19)`→`BIGINT`, `NUMBER(1~9)`→`INTEGER`, `NUMBER(10~14)`→`BIGINT`, `NUMBER(p,s)`→`NUMERIC(p,s)`, `VARCHAR2(n CHAR)`→`VARCHAR(n)`, `CLOB`→`TEXT`
- PK 기본값: `seqXxx.NEXTVAL` → `nextval('seqXxx')` (JPA `@SequenceGenerator`는 그대로 사용)
- 제약조건용 유니크 인덱스 57개는 생략 (PK·UNIQUE 제약이 같은 이름의 인덱스를 자동 생성)
- 더미데이터: `NUMTODSINTERVAL(n, 'HOUR')` → `(n * INTERVAL '1 hour')`, `ROWNUM = 1` → `LIMIT 1`
- 따옴표 없는 이름은 소문자로 저장됨 (`tblMember` → `tblmember`). SQL·JPA 모두 따옴표 없이 쓰면 그대로 동작

## eXERD에서 다시 내보낼 때

eXERD 모델은 아직 Oracle 기준이다. DBMS를 PostgreSQL로 바꿔 내보내거나, Oracle로 내보낸 뒤 위 규칙대로 변환한다.
`tblMember.lastLoginAt TIMESTAMP` 컬럼이 ERD에 있는지도 확인한다 (`dummy.sql`이 사용).
