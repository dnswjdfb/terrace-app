// 처음 한 번: npm run setup
// 환경변수 파일 만들기 → 패키지 설치 → 전용 MySQL 켜기 → DB·계정 만들기 → 테이블 생성 → 초기 데이터 → 클럽 엠블럼
// 여러 번 실행해도 안전합니다 (있는 파일·데이터는 그대로 두고 빠진 것만 채움).
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PORT, sql, up } from './mysql.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BACKEND = path.join(ROOT, 'backend');
const FRONTEND = path.join(ROOT, 'frontend');
const DB_NAME = 'terrace';
const DB_USER = 'terrace';

const step = (msg) => console.log(`\n\x1b[36m▶ ${msg}\x1b[0m`);

function run(cmd, args, cwd = ROOT, { optional = false } = {}) {
  // 인자는 모두 이 파일에 적힌 고정값이라 한 줄 명령으로 셸에 넘깁니다 (Windows 의 npm/npx 실행용)
  const r = spawnSync([cmd, ...args].join(' '), { cwd, stdio: 'inherit', shell: true });
  if (r.status !== 0) {
    if (optional) return false;
    console.error(`\n실패: ${cmd} ${args.join(' ')}`);
    process.exit(r.status ?? 1);
  }
  return true;
}

// 1. 환경변수 파일 (backend 설치 때 prisma generate 가 DATABASE_URL 을 읽으므로 먼저)
step('환경변수 파일');
const backendEnv = path.join(BACKEND, '.env');
if (!existsSync(backendEnv)) {
  const pw = crypto.randomBytes(18).toString('hex');
  writeFileSync(
    backendEnv,
    [
      '# npm run setup 이 만든 파일입니다 (git 에 올라가지 않음)',
      `SESSION_SECRET=${crypto.randomBytes(32).toString('hex')}`,
      '# 프로젝트 전용 MySQL (scripts/mysql.mjs)',
      `DATABASE_URL="mysql://${DB_USER}:${pw}@127.0.0.1:${PORT}/${DB_NAME}"`,
      'PORT=4000',
      'FRONTEND_ORIGIN=http://localhost:3000',
      '',
    ].join('\n')
  );
  console.log('backend/.env 를 만들었어요 (세션 키, DB 비밀번호는 무작위로 생성)');
} else {
  console.log('backend/.env 가 이미 있어요');
}
const frontendEnv = path.join(FRONTEND, '.env.local');
if (!existsSync(frontendEnv)) {
  copyFileSync(path.join(FRONTEND, '.env.example'), frontendEnv);
  console.log('frontend/.env.local 을 만들었어요');
} else {
  console.log('frontend/.env.local 이 이미 있어요');
}

// 2. 패키지
step('패키지 설치');
if ([ROOT, BACKEND, FRONTEND].every((d) => existsSync(path.join(d, 'node_modules')))) {
  console.log('이미 설치돼 있어요 (다시 설치하려면 npm run install:all)');
} else {
  run('npm', ['run', 'install:all']);
}

const url = readFileSync(backendEnv, 'utf8').match(/^DATABASE_URL="?([^"\r\n]+)"?/m)?.[1];
const parsed = url && new URL(url);
const usesLocalDb = parsed && ['127.0.0.1', 'localhost'].includes(parsed.hostname) && Number(parsed.port) === PORT;

// 3~4. 전용 MySQL + DB·계정
if (usesLocalDb) {
  step(`프로젝트 전용 MySQL 켜기 (127.0.0.1:${PORT})`);
  await up();

  step('DB·계정 만들기');
  const user = decodeURIComponent(parsed.username);
  const pw = decodeURIComponent(parsed.password).replace(/'/g, "''");
  const db = parsed.pathname.slice(1);
  sql(
    [
      `CREATE DATABASE IF NOT EXISTS \`${db}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
      ...['localhost', '127.0.0.1'].flatMap((host) => [
        `CREATE USER IF NOT EXISTS '${user}'@'${host}' IDENTIFIED BY '${pw}'`,
        `ALTER USER '${user}'@'${host}' IDENTIFIED BY '${pw}'`,
        // 이 MySQL 은 이 프로젝트 전용이라 전체 권한을 줍니다 (prisma migrate dev 의 임시 DB 생성에 필요)
        `GRANT ALL PRIVILEGES ON *.* TO '${user}'@'${host}'`,
      ]),
      'FLUSH PRIVILEGES',
    ].join(';\n')
  );
  console.log(`DB '${db}', 계정 '${user}' 준비 완료`);
} else {
  step('DB');
  console.log('backend/.env 의 DATABASE_URL 이 다른 MySQL 을 가리켜서, 그 DB 를 그대로 씁니다');
}

// 5. 테이블 + 초기 데이터
step('테이블 만들기 (prisma migrate deploy)');
run('npx', ['prisma', 'migrate', 'deploy'], BACKEND);
step('초기 데이터 넣기 (리그, 클럽, 상품, 재고, 쿠폰)');
run('npm', ['run', 'db:seed'], BACKEND);

// 6. 클럽 엠블럼 (상표라 git 에 없음 — 로컬에서 한 번 받음)
step('클럽 엠블럼');
if (existsSync(path.join(FRONTEND, 'public', 'crests'))) {
  console.log('이미 받아 뒀어요');
} else if (!run('npx', ['tsx', 'scripts/fetch-club-crests.ts'], BACKEND, { optional: true })) {
  console.log('엠블럼을 받지 못했어요 (인터넷 연결 확인). 나중에 backend 에서 npx tsx scripts/fetch-club-crests.ts');
}

console.log('\n\x1b[32m✓ 준비 끝! npm run dev 후 http://localhost:3000 을 여세요.\x1b[0m');
