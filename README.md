# TERRACE

프리미어리그·세리에 A·라리가 60개 클럽 유니폼 쇼핑몰 (비상업적 포트폴리오 프로젝트). 잡지형 디자인.
설계와 API 목록은 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)에 있습니다.
자주 겪은 문제와 해결 과정은 [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md)에 정리했습니다.

| 폴더 | 내용 | 주소 |
|---|---|---|
| `frontend/` | Next.js 16 화면 | http://localhost:3000 |
| `backend/` | Express 5 REST API + Prisma + MySQL 8.4 | http://localhost:4000/api |

## 실행

처음 한 번 (Node.js 20 이상, MySQL 8 설치 필요):

```bash
npm run setup
```

환경변수 파일 만들기, 패키지 설치, 프로젝트 전용 MySQL 준비, 테이블 생성, 초기 데이터, 클럽 엠블럼까지 한 번에 합니다. 여러 번 실행해도 안전합니다.

그다음부터는:

```bash
npm run dev        # DB + 백엔드 + 프론트 함께 실행 → http://localhost:3000
npm run dev:api    # DB + 백엔드만
npm run dev:web    # 프론트만
npm run db:down    # 전용 MySQL 끄기 (dev 를 멈춰도 DB 는 켜진 채로 남습니다)
```

브라우저에서는 http://localhost:3000 만 열면 됩니다. 프론트가 `/api/*` 요청을 백엔드로 넘겨 줍니다.

### 프로젝트 전용 MySQL

`scripts/mysql.mjs`가 컴퓨터에 설치된 MySQL 프로그램으로 **이 프로젝트만 쓰는 MySQL**을 `127.0.0.1:3307`에 띄웁니다.

- 데이터는 `.mysql/` 폴더에 있고 git 에 올라가지 않습니다. 원래 쓰던 MySQL(3306)과 섞이지 않습니다.
- `backend/.env`의 DB 비밀번호와 세션 키는 `npm run setup`이 무작위로 만듭니다.
- MySQL 위치를 못 찾으면 `MYSQL_BIN`에 bin 폴더 경로를, 3307 포트가 이미 쓰이면 `TERRACE_DB_PORT`에 다른 포트를 지정하세요.
- 처음부터 다시 하려면 `npm run db:down` 후 `.mysql/` 폴더와 `backend/.env`를 지우고 `npm run setup`.
- 직접 설치한 MySQL 을 쓰고 싶으면 `backend/.env`의 `DATABASE_URL`을 그 주소로 바꾸면 됩니다. 그러면 setup 은 전용 MySQL 을 띄우지 않습니다.

## DB 작업 (backend 폴더에서)

| 명령 | 하는 일 |
|---|---|
| `npm run db:migrate` | `prisma/schema.prisma`를 바꾼 뒤 마이그레이션을 만들고 적용 |
| `npm run db:seed` | 초기 데이터 넣기 (여러 번 실행해도 중복되지 않음) |
| `npm run db:studio` | 브라우저에서 테이블 보기·수정 (Prisma Studio) |

## 사진 다시 만들기 (backend 폴더에서)

사진 파일은 이미 `frontend/public/`에 들어 있어서 보통은 실행할 필요가 없습니다.

| 명령 | 하는 일 |
|---|---|
| `npx tsx --env-file=.env scripts/import-kit-photos.ts` | **실제 상품 사진 넣기.** `assets/kits/`에 `{클럽}-home.jpg` (away, third)를 넣거나 `assets/kits/urls.csv`에 `{클럽}-{종류},{이미지 주소}`를 적고 실행 (git에 올리지 않음) |
| `npx tsx scripts/generate-product-images.ts [클럽...]` | 흰 티셔츠 사진에 유니폼 색·무늬를 입혀 상품 사진 생성 (`public/products/`) |
| `npx tsx scripts/fetch-club-photos.ts [slug...]` | Wikimedia Commons에서 리그·클럽 배너 사진 받기 (`public/clubs/`, `public/leagues/`, `prisma/data/photos.json`) |
| `npx tsx scripts/import-retro.ts` | 레트로 유니폼(1990~2010) 사진 받기·가공 → `frontend/public/kits/retro/`, `prisma/data/retro.json` (입력 `assets/kits/retro-copa.json`, git에 올리지 않음). 받은 뒤 시드 다시 실행 |
| `npx tsx scripts/kit-palettes.ts` | 실제 유니폼 사진에서 유니폼 색 두 가지를 뽑아 `frontend/src/lib/kit-palettes.json`에 저장 (첫 화면 슬라이드 바탕색). 사진을 바꾼 뒤 다시 실행 |
| `npx tsx scripts/fetch-squads.ts` | 위키백과에서 클럽 1군 명단 받기 (`prisma/data/squads.json`, 받은 뒤 시드 다시 실행). `--reprint`는 다시 받지 않고 등판 표기만 새로 계산 |
| `npx tsx scripts/fetch-club-crests.ts` | 클럽 엠블럼 받기 (`public/crests/`). 상표라서 git에 올리지 않으므로, 새로 내려받은 컴퓨터에서는 한 번 실행 |
| `node scripts/build-shirt-mask.mjs` | 티셔츠 원본 사진을 바꿨을 때 옷 영역 마스크 다시 만들기 |

사진을 바꾼 뒤에는 `npm run db:seed`로 DB의 사진 정보(출처 포함)를 갱신하세요. 출처는 사이트의 `/credits` 페이지에 표시됩니다.

관리자 API(`/api/admin/*`)를 쓰려면 DB에서 해당 회원의 `role`을 `ADMIN`으로 바꾸세요.
