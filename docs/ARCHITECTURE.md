# TERRACE: 아키텍처 설계

> 프리미어리그·세리에 A·라리가 60개 클럽 유니폼을 판매하는 포트폴리오용 쇼핑몰. 화면은 스포츠 브랜드 스토어 형식.
> `frontend/`(Next.js 화면)와 `backend/`(Express REST API + Prisma + MySQL)를 나눈 구조.

---

## 1. 브랜드와 디자인

| 항목 | 값 |
|---|---|
| 이름 | **TERRACE**: 영국 축구장의 입석 응원석(terrace)에서 따옴 |
| 콘셉트 | 스포츠 브랜드 온라인 스토어. 흰 바탕, 검정, 큰 사진, 굵은 압축 대문자 제목, 알약형 버튼 |
| Ink | `#111111` (글자, 버튼) |
| Chalk | `#FFFFFF` (배경), Surface `#F2F2F2` (상품 사진 바탕), Paper deep `#F5F5F5` (구획 배경) |
| Line / Muted / Sale | `#E5E5E5` / `#707072` / `#D43F21` |
| Club | `--club`, `--club-fg`, `--club-accent`: 클럽 페이지·상품 페이지의 테마 색. 기본값은 Ink |
| 폰트 | 제목 `Barlow Condensed` 800 대문자(`.headline`), 본문 `Barlow`, 한글 `IBM Plex Sans KR` |

### 내비게이션
- 상단 리그 메뉴(`frontend/src/components/layout/league-nav.tsx`): Premier League / Serie A / LaLiga. 리그 이름에 마우스를 올리거나 키보드로 포커스하면 그 리그의 20개 클럽이 펼쳐지고, 메뉴 밖으로 나가면(또는 Esc) 닫힌다.
- 모바일·태블릿(`mobile-nav.tsx`): 메뉴 버튼 → 리그별로 접히는 클럽 목록.
- 데이터는 `GET /api/leagues`(리그 + 클럽) 하나로 받고 1시간 캐시한다 (`frontend/src/lib/clubs.ts`).

### 클럽 테마
- 테마는 주소로 정한다: `/clubs/{클럽}`, `/products/{클럽}-{종류}-{시즌}`에서는 그 클럽 색, 나머지 페이지는 기본색.
- 규칙은 `frontend/src/lib/club-theme.ts` 한 곳에 있고, `layout.tsx`의 인라인 스크립트가 첫 화면 전에 적용해 깜빡임을 막는다. 페이지 이동 때는 `ClubThemeSync`가 바꾼다.
- 예전 주소 `/?club=slug`는 `proxy.ts`가 `/clubs/slug`로 보낸다.

### ⚠️ 상표·사진 원칙
리그 로고, 클럽 엠블럼·마스코트, 공식 유니폼·선수 사진은 상표·저작권·초상권 보호 대상이다.
- 클럽 **이름과 팀 컬러**를 데이터로 사용한다.
- **엠블럼**: 배포·판매하지 않는 로컬 개인 실행용으로만 표시한다. 영어 위키백과 클럽 문서의 대표 이미지를 받아(`backend/scripts/fetch-club-crests.ts`) `frontend/public/crests/`에 두고, 이 폴더는 `.gitignore`로 저장소에서 뺀다. 파일이 없으면 팀 컬러 점으로 대신 표시한다. **배포하거나 공개 저장소·공개 포트폴리오에 올릴 때는 엠블럼을 빼야 한다.**
- **상품 사진**: 실제 판매 사진(브랜드·구단 저작물, 로컬 개인 실행 전용)은 `backend/assets/kits/`(파일 또는 `urls.csv`)에 넣고 `scripts/import-kit-photos.ts`로 넣는다 (800×1000 4:5로 맞춤, `frontend/public/kits/`, git 제외). 지금 `urls.csv`에는 51개 구단 141벌의 26/27 성인 레플리카 저지 사진 주소가 들어 있다 (국내·해외 축구용품점, 구단 공식 스토어, 제조사 공식 사이트의 공개 상품 페이지에서 고름). 모으는 데 쓴 스크립트는 `backend/assets/kits/tools/`(git 제외)에 있다. 사진이 없는 상품은 흰 티셔츠 사진에 색·무늬를 입힌 합성 사진(`scripts/generate-product-images.ts`)을 쓴다.
- **클럽 배너 사진**: 60개 클럽 모두 홈 구장 사진. 영어 위키백과 구장 문서의 대표 사진(자유 라이선스만)을 먼저 쓰고, 없거나 흐릿하면 Commons 검색 결과에서 고른다. 선명도(라플라시안 분산 150 미만)로 흐린 사진을 자동으로 거른다. 모두 Wikimedia Commons 공식 API로 받는다 (`backend/scripts/fetch-club-photos.ts`). CC0·퍼블릭 도메인·CC BY·CC BY-SA만 허용한다.
- 모든 사진의 작가·라이선스·원본 주소를 DB에 저장하고, 배너 아래와 `/credits` 페이지에 표시한다 (CC 라이선스 조건).
- 마킹 미리보기는 SVG 유니폼 렌더러로 그린다 (아래 4-1).
- 푸터는 한 줄로 짧게: 로고, 리그·전체 상품·사진 출처 링크, 저작권 표시.

---

## 2. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 프론트엔드 | **Next.js 16 (App Router)** + TypeScript | SSR, 스트리밍, Cache Components |
| 백엔드 | **Express 5** + TypeScript (tsx로 실행) | 화면과 분리된 REST API. 프론트 외 다른 클라이언트(앱 등)도 같은 API 사용 가능 |
| 스타일 | **Tailwind CSS** + shadcn/ui | 빠른 개발, 디자인 토큰 관리 |
| 클라이언트 상태 | **Zustand** (+ persist) | 장바구니, 마킹 에디터 상태 |
| 서버 상태 | React Server Components + TanStack Query (필요한 곳만) | 목록 무한 스크롤, 재고 실시간 확인 |
| 폼/검증 | React Hook Form + **Zod** | 프론트와 서버에서 같은 스키마 공유 |
| DB/ORM | **Prisma** + **MySQL 8.4** (로컬: Windows 서비스 `MySQL84`, 배포: 클라우드 MySQL로 교체 예정) | 타입 안전 쿼리. 접속 정보는 `backend/.env`의 `DATABASE_URL` |
| 인증 | 이메일 로그인: 직접 구현 (jose JWT 쿠키 + scrypt) / 소셜 로그인: 추후 추가 | 아래 "현재 인증 구조" 참고 |
| 결제 | **토스페이먼츠 테스트 모드** | 실제와 같은 결제 흐름, 결제 승인 검증 |
| 이미지 | 자유 라이선스 사진 + sharp 가공 + Next/Image, 마킹은 SVG 렌더러 | 저작권 문제 회피 |
| 테스트 | Vitest + Playwright | 단위 테스트, 구매 흐름 E2E 테스트 |
| 배포 | **Vercel** + 클라우드 MySQL (미정) | 무료, 미리보기 배포 |

### 프론트 ↔ 백엔드 연결
- 브라우저는 항상 `localhost:3000/api/*`로 요청하고, `frontend/next.config.ts`의 **rewrites**가 백엔드(`localhost:4000`)로 넘긴다. 주소가 하나라서 CORS·쿠키 문제가 없다.
- 서버 컴포넌트는 `frontend/src/lib/api/server.ts`로 백엔드를 직접 부르고, 로그인이 필요한 요청에는 사용자의 쿠키를 함께 보낸다.
- 브라우저 코드는 `frontend/src/lib/api/client.ts`를 쓴다.

### 인증
| 파일 | 역할 |
|---|---|
| `backend/src/auth/routes.ts` | 회원가입, 로그인, 로그아웃, 내 정보 (`/api/auth/*`) |
| `backend/src/auth/session.ts` | 세션 JWT(HS256, 7일)를 httpOnly 쿠키로 발급·검증 |
| `backend/src/auth/password.ts` | scrypt 비밀번호 해시 |
| `backend/src/auth/middleware.ts` | 모든 요청에서 쿠키를 검증해 `req.user`를 채움, 관리자 권한 검사 |
| `frontend/src/proxy.ts` | 쿠키가 없으면 로그인 필요 페이지(`/mypage`, `/cart`, `/checkout`, `/orders`)에서 `/login`으로 보내는 1차 검사 |

### API 목록 (`/api`)
| 영역 | 엔드포인트 |
|---|---|
| 인증 | `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| 리그·클럽 | `GET /leagues` (리그 + 클럽, 메뉴용), `GET /leagues/:slug`, `GET /clubs`, `GET /clubs/:slug` (배너 사진 포함) |
| 상품 | `GET /products?league&club&kit&sort&sale`, `GET /products/:slug` |
| 리뷰 | `GET /products/:slug/reviews`, `POST /products/:slug/reviews` (구매자만) |
| 장바구니 | `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:id`, `DELETE /cart/items/:id`, `DELETE /cart` |
| 찜 | `GET /wishlist`, `PUT /wishlist/:productId`, `DELETE /wishlist/:productId` |
| 배송지 | `GET /addresses`, `POST /addresses`, `PUT /addresses/:id/default`, `DELETE /addresses/:id` |
| 주문·결제 | `POST /orders/coupon-preview`, `POST /orders/quote` (바로 구매 금액 계산), `POST /orders` (`items`가 있으면 바로 구매), `POST /orders/:no/pay`, `POST /orders/:no/cancel`, `GET /orders`, `GET /orders/:no` |
| 관리자 | `GET /admin/orders`, `PATCH /admin/orders/:no`, `PATCH /admin/variants/:id`, `PATCH /admin/products/:slug` |

에러 응답은 항상 `{ message, errors? }` 모양이고, `errors`는 입력 필드별 메시지다.

---

## 3. 시스템 구성도

```mermaid
flowchart LR
  U[사용자 브라우저] -->|localhost:3000| F

  subgraph F[frontend: Next.js]
    RSC[Server Components<br/>목록·상세·장바구니 SSR]
    CC[Client Components<br/>마킹 미리보기·장바구니 조작]
    RW[rewrites<br/>/api/* 프록시]
  end

  subgraph B[backend: Express :4000]
    R[REST API<br/>/api/*]
    P[(Prisma)]
  end

  RSC -->|fetch + 쿠키| R
  CC --> RW --> R
  R --> P --> DB[(MySQL 8.4)]
  R -.->|추후 결제 승인 API| T[토스페이먼츠]
```

---

## 4. 핵심 기능

### 4-1. SVG 유니폼 렌더러 + 마킹 미리보기 ⭐ (포트폴리오 핵심)
- 유니폼 템플릿 SVG 몇 종(단색, 세로 줄무늬, 가로 줄무늬, 하프, 사선 등)을 만든다.
- 클럽 데이터의 `primaryColor`, `secondaryColor`, `pattern`으로 유니폼을 그린다.
- 상세 페이지에서 **이름과 등번호를 입력하면 등판에 실시간으로 반영**된다 (앞뒤 뒤집기 애니메이션 포함).
- 마킹 규칙 검증: 영문 대문자 12자 이내, 번호 1~99 (Zod 스키마)
- 마킹은 **선수 선택**(26/27 1군 명단에서 검색·포지션 필터로 고르기)과 **직접 입력** 두 가지. 선수를 고른 뒤 직접 입력에서 고칠 수 있다. `/products/[slug]?player=10`으로 들어오면 그 선수로 미리 채워진다.
- 선수 명단은 영어 위키백과 클럽 문서의 1군 명단 표(`{{Fs player}}`)에서 받는다 (`backend/scripts/fetch-squads.ts` → `prisma/data/squads.json`). 등판 표기(printName)는 성을 기본으로 하고, 유명 선수는 실제 표기(VINI JR., LAMINE YAMAL 등)로 덮어쓴다. 명단 표 형식이 다른 클럽(노팅엄 포리스트)은 직접 입력만 된다.

### 4-2. 리그·클럽 탐색
- `/`: 첫 화면 **슬라이드**(`components/home/hero-carousel.tsx`: 이달의 유니폼 + 에디터 추천 5장, 5초마다 자동 넘김, 화살표·점·스와이프·방향키·일시정지, 바탕색이 클럽 색으로 바뀜, 10번 선수 마킹 바로가기), 혜택 바, **오늘의 추천**(실제 사진이 있는 유니폼 중 요청마다 무작위 4개, "다른 추천 보기"로 다시 뽑기)(정품·무료 배송·마킹·교환), 종류별 타일(홈/어웨이/서드/세일), 새 시즌 유니폼, **인기 마킹**(클럽별 10번 선수 등판 미리보기 → 선수가 채워진 상세로), 리그 타일, 클럽 스포트라이트(나폴리 100주년), 할인, 회원 혜택 띠, 클럽 엠블럼 색인 (경쟁 쇼핑몰 Unisport·Pro:Direct·Futbol Emotion 홈 구성을 참고)
- `/leagues/[slug]`: 리그 배너 사진, 클럽 목록, 종류·정렬 필터가 있는 상품 목록
- `/clubs/[slug]`: 클럽 배너 사진(별명 동물·상징물 또는 도시) + 홈·어웨이·서드 유니폼, 같은 리그 다른 클럽
- `/shop`: 전체 상품 (리그, 종류, 정렬, 할인만)
- `/search?q=`: 검색. 헤더 돋보기를 누르면 바로 열리는 검색 창(치는 동안 선수 마킹·유니폼 미리 보기)과 전체 결과 페이지. 낱말마다 클럽 이름(한글·영문·약칭)·상품명·시즌에 맞춰 찾고, "홈/어웨이/서드", "레트로" 같은 말은 조건으로 쓴다. 선수 이름을 치면 그 선수 마킹이 채워진 상품으로 간다 (`GET /api/search`)
- 최근 본 상품: 상품 상세를 열면 브라우저(localStorage)에 최대 12개 기록, 홈에 "Recently Viewed" 줄로 보여 준다
- 레트로 유니폼(1990~2010): `/shop?retro=1`, 홈 "Retro Classics" 줄. 사진 기준은 **모델 없이 옷만, 흰 바탕, 상품당 1장**. COPA Football 공개 상품 목록과 Pro:Direct 레트로 목록(옷만 찍은 사진이 있는 것만)에서 받아 `backend/scripts/import-retro.ts`로 가공(바탕을 흰색으로, 800x1000 가운데 정렬). 레플리카만 팔고 선수 명단은 없어 마킹은 직접 입력만 된다
- `/credits`: 사진 출처·라이선스
- `/pk`: 숨은 승부차기 미니 게임 (바닥글 오른쪽 아래 작은 공을 눌러야 들어간다). 공을 끌어 조준, 키퍼가 무작위로 다이빙, 5번 슛
- 필터 상태는 **URL 쿼리스트링**과 동기화한다 (공유 가능, 뒤로가기 유지).

### 4-3. 상품 옵션과 재고
- 옵션 조합: `사이즈 × 버전(레플리카/어센틱)` → `ProductVariant`
- 마킹은 재고와 무관한 추가 옵션이다 (가격만 더해짐).
- 주문할 때 트랜잭션 안에서 조건부 차감(`stock >= qty`)으로 **재고가 마이너스가 되지 않게** 막는다.

### 4-4. 장바구니
- 비회원: Zustand persist (localStorage)
- 로그인: 서버 DB 장바구니와 병합(merge)
- 같은 상품이라도 마킹이 다르면 별도 항목으로 담는다.

### 4-5. 결제 흐름 (토스페이먼츠)
```mermaid
sequenceDiagram
  participant C as Client
  participant S as Next.js Server
  participant T as Toss
  C->>S: 주문 생성 (PENDING, 금액 서버 계산)
  S-->>C: orderId, amount
  C->>T: 결제창 호출
  T-->>C: successUrl?paymentKey&orderId&amount
  C->>S: /api/payments/confirm
  S->>S: 금액 위변조 검증 + 재고 차감 (트랜잭션)
  S->>T: 결제 승인 API
  T-->>S: DONE
  S-->>C: 주문 완료 (PAID)
```

### 4-6. 그 밖의 기능 (2차)
- 사이즈 가이드 + 키·몸무게 기반 사이즈 추천
- 위시리스트, 최근 본 상품
- 관리자: 상품·재고 관리, 주문 상태 변경, 매출 차트
- 리뷰 (사이즈 체감 평가: 작아요 / 정사이즈 / 커요)

---

## 5. 데이터 모델

전체 정의는 `backend/prisma/schema.prisma`에 있다. 바꾼 뒤에는 `npm run db:migrate`(backend)로 마이그레이션을 만든다.

| 테이블 | 내용 |
|---|---|
| `users` | 회원 (이메일, 비밀번호 해시, 이름, 연락처, 권한 USER/ADMIN) |
| `addresses` | 배송지 (기본 배송지 1개) |
| `leagues` | 리그 (프리미어리그, 세리에 A, 라리가) + 배너 사진과 출처 |
| `clubs` | 클럽 이름, 약칭, 테마 색, 엠블럼 주소(로컬 전용), 소속 리그, 배너 사진 주제(symbol)와 사진·출처 |
| `products` | 유니폼 (시즌, 홈/어웨이/서드, SVG 디자인, 정가, 할인가, 판매 상태) |
| `product_images` | 상품 사진 주소와 원본 출처 (파일은 `frontend/public/products/`, 주소만 저장) |
| `players` | 클럽 1군 선수 (등번호, 이름, 등판 표기, 포지션, 주장 여부). 클럽+등번호 유일 |
| `product_variants` | 사이즈 × 버전(레플리카/어센틱)별 SKU, 추가금, **재고** |
| `cart_items` | 장바구니 (같은 옵션이라도 마킹이 다르면 별도 항목) |
| `wishlist_items` | 찜 |
| `coupons` | 코드 입력형 쿠폰 (정률/정액, 최소 주문 금액, 최대 할인, 기간) |
| `orders` | 주문 (금액은 서버 계산, 배송지 스냅샷, 상태) |
| `order_items` | 주문 시점의 상품명·옵션·가격 스냅샷 |
| `payments` | 결제 (지금은 MOCK 가상 결제, 토스 연동 시 TOSS) |
| `reviews` | 리뷰 (별점, 사이즈 체감). 결제 완료한 상품만 작성 가능 |

### 가격 정책 (`backend/src/config/pricing.ts`)
| 항목 | 금액 |
|---|---|
| 홈·어웨이 레플리카 | 139,000원 |
| 서드 레플리카 | 129,000원 |
| 시즌 할인 | 7개 상품 89,000~109,000원 (`prisma/seed.ts`의 `ON_SALE`) |
| 어센틱 추가금 | +60,000원 |
| 마킹 | 이름 10,000원 + 번호 10,000원 |
| 배송비 | 3,000원 (할인 후 50,000원 이상 무료) |
| 쿠폰 | `WELCOME10` 10% (5만 원 이상, 최대 2만 원), `TERRACE5000` 5,000원 (10만 원 이상) |

### 주문·결제·재고 규칙
1. `POST /orders`: 장바구니로 주문을 만든다(PENDING). 금액은 DB 가격으로 다시 계산한다.
2. `POST /orders/:no/pay`: 클라이언트가 보낸 금액이 주문 금액과 다르면 거절한다(위변조 방지). 재고는 `stock >= 수량`일 때만 줄이는 **조건부 차감**이라, 동시에 결제해도 마이너스가 되지 않는다. 하나라도 실패하면 트랜잭션 전체를 되돌린다.
3. `POST /orders/:no/cancel`: 배송 전이면 취소하고, 결제된 주문은 재고를 되돌린다.

---

## 6. 폴더 구조

```
terrace-app/
├─ package.json              # npm run dev 로 프론트·백엔드 함께 실행
├─ docs/                     # 설계 문서
├─ backend/                  # Express REST API (localhost:4000)
│  ├─ .env                   # DB 주소, 세션 비밀키 (커밋 금지)
│  ├─ prisma.config.ts
│  ├─ prisma/
│  │  ├─ schema.prisma       # 테이블 정의
│  │  ├─ migrations/         # 테이블 변경 기록
│  │  ├─ data/catalog.ts     # 리그·클럽·유니폼 원본 데이터 (시드와 사진 스크립트가 함께 씀)
│  │  ├─ data/photos.json    # 배너 사진 주소·작가·라이선스 (fetch-club-photos 가 만듦)
│  │  └─ seed.ts             # 3개 리그, 60개 클럽, 180개 상품, 재고, 사진, 쿠폰
│  ├─ assets/                # 상품 사진 원본(흰 티셔츠)과 옷 영역 마스크
│  ├─ scripts/               # build-shirt-mask, generate-product-images, fetch-club-photos
│  └─ src/
│     ├─ index.ts, app.ts    # 서버 시작, 라우트 연결
│     ├─ config/             # 환경변수, 가격 정책
│     ├─ db/prisma.ts        # DB 연결
│     ├─ lib/http.ts         # 에러 응답, 입력 검증
│     ├─ auth/               # 회원가입·로그인·세션
│     ├─ modules/            # clubs, products, cart, wishlist, addresses, orders, admin
│     └─ generated/prisma/   # Prisma가 만드는 코드 (커밋 안 함)
└─ frontend/                 # Next.js 화면 (localhost:3000)
   ├─ .env.local             # BACKEND_URL
   ├─ next.config.ts         # /api → 백엔드 프록시
   ├─ public/brand/          # 로고
   ├─ public/products/       # 상품 사진 180장 (스크립트가 만듦)
   ├─ public/clubs/, leagues/ # 배너 사진 (스크립트가 받음)
   └─ src/
      ├─ proxy.ts            # 로그인 필요 페이지 1차 검사
      ├─ app/                # 홈, 상품 상세, 장바구니, 주문, 주문 상세, 마이페이지, 로그인, 회원가입
      ├─ components/         # kit(유니폼 렌더러), product, cart, checkout, auth, layout
      └─ lib/                # api(서버·브라우저 호출, 타입), 클럽 테마, 포맷
```

---

## 7. 렌더링 전략

| 페이지 | 전략 | 이유 |
|---|---|---|
| 홈, 클럽 목록 | SSG + ISR(1시간) | 자주 바뀌지 않음, 빠른 첫 로딩 |
| 상품 목록 | SSR (searchParams) | 필터 조합이 다양함, SEO 필요 |
| 상품 상세 | ISR + 재고만 클라이언트에서 조회 | SEO와 실시간 재고를 함께 충족 |
| 장바구니, 결제, 마이페이지 | CSR / 동적 렌더링 | 사용자별 데이터 |

---

## 8. 개발 로드맵

| 단계 | 내용 |
|---|---|
| **1주차** | 프로젝트 세팅, 디자인 토큰, Prisma 스키마, 시드 데이터, 공통 레이아웃 |
| **2주차** | SVG 유니폼 렌더러, 클럽·상품 목록, 필터 |
| **3주차** | 상품 상세, 마킹 에디터, 장바구니 |
| **4주차** | 로그인, 주문, 토스 결제, 재고 트랜잭션 |
| **5주차** | 마이페이지, 관리자, E2E 테스트, 배포, README 정리 |

## 9. README에 강조할 이야기
1. 상표 제약 때문에 직접 만든 **SVG 유니폼 렌더러**와 실시간 마킹 미리보기
2. 동시 주문 상황에서 **재고가 마이너스가 되지 않도록 한 방법**
3. 결제 **금액 위변조를 막는 서버 검증**
4. 필터 상태와 URL 동기화, 렌더링 전략을 고른 근거
