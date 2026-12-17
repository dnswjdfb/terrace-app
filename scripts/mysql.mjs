// 프로젝트 전용 MySQL — 컴퓨터에 설치된 MySQL 프로그램으로, 데이터는 이 폴더의 .mysql/ 에 따로 둡니다.
// 원래 쓰던 MySQL(3306)과 데이터·계정이 섞이지 않습니다.
//
//   node scripts/mysql.mjs up      켜기 (처음이면 데이터 폴더 만들기), 이미 켜져 있으면 그대로
//   node scripts/mysql.mjs down    끄기
//   node scripts/mysql.mjs status  켜져 있는지 확인
//   node scripts/mysql.mjs sql "<SQL>"   root 로 SQL 실행 (설정용)
//
// MySQL 위치를 못 찾으면 MYSQL_BIN 환경변수에 bin 폴더 경로를 넣으세요.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readdirSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOME = path.join(ROOT, '.mysql');
const DATA = path.join(HOME, 'data');
const LOG = path.join(HOME, 'mysqld.log');
export const PORT = Number(process.env.TERRACE_DB_PORT) || 3307;
const exe = process.platform === 'win32' ? '.exe' : '';

function findBin() {
  const candidates = [];
  if (process.env.MYSQL_BIN) candidates.push(process.env.MYSQL_BIN);
  for (const base of ['C:/Program Files/MySQL', 'C:/Program Files (x86)/MySQL']) {
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base).filter((n) => n.startsWith('MySQL Server')).sort().reverse()) {
      candidates.push(path.join(base, d, 'bin'));
    }
  }
  candidates.push('/usr/local/mysql/bin', '/opt/homebrew/bin', '/usr/local/bin', '/usr/sbin', '/usr/bin');
  const bin = candidates.find((d) => existsSync(path.join(d, `mysqld${exe}`)));
  if (!bin) {
    console.error('[db] mysqld 를 찾지 못했어요. MySQL 8 을 설치하거나 MYSQL_BIN 에 bin 폴더 경로를 넣어 주세요.');
    process.exit(1);
  }
  return bin;
}

const tool = (name) => path.join(findBin(), `${name}${exe}`);

const isOpen = () =>
  new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port: PORT });
    s.once('connect', () => (s.end(), resolve(true)));
    s.once('error', () => resolve(false));
    s.setTimeout(1000, () => (s.destroy(), resolve(false)));
  });

const ping = () =>
  spawnSync(tool('mysqladmin'), ['-h127.0.0.1', `-P${PORT}`, '-uroot', '--connect-timeout=2', 'ping'], { encoding: 'utf8' })
    .status === 0;

export function sql(statement) {
  const r = spawnSync(tool('mysql'), ['-h127.0.0.1', `-P${PORT}`, '-uroot', '--default-character-set=utf8mb4', '-e', statement], {
    encoding: 'utf8',
  });
  if (r.status !== 0) throw new Error(r.stderr || 'SQL 실행 실패');
  return r.stdout;
}

function initialize() {
  console.log('[db] 처음 실행 — 데이터 폴더를 만드는 중 (.mysql/data)…');
  mkdirSync(HOME, { recursive: true });
  // 이 MySQL 은 127.0.0.1 에서만 접속을 받으므로 root 비밀번호 없이 만듭니다 (앱은 terrace 계정을 씁니다)
  const r = spawnSync(tool('mysqld'), ['--initialize-insecure', `--datadir=${DATA}`], { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(r.stderr || r.stdout);
    process.exit(1);
  }
}

export async function up() {
  if (await isOpen()) {
    if (ping()) return console.log(`[db] 이미 켜져 있어요 (127.0.0.1:${PORT})`);
    console.error(`[db] ${PORT} 포트를 다른 프로그램이 쓰고 있어요. TERRACE_DB_PORT 로 다른 포트를 지정하세요.`);
    process.exit(1);
  }
  if (!existsSync(DATA)) initialize();

  const out = openSync(LOG, 'a');
  const child = spawn(
    tool('mysqld'),
    [
      `--datadir=${DATA}`,
      `--port=${PORT}`,
      '--bind-address=127.0.0.1',
      '--mysqlx=OFF',
      '--character-set-server=utf8mb4',
      '--collation-server=utf8mb4_unicode_ci',
      '--console',
    ],
    { detached: true, stdio: ['ignore', out, out], windowsHide: true }
  );
  child.unref();

  for (let i = 0; i < 60; i++) {
    if (ping()) return console.log(`[db] 켜졌어요 (127.0.0.1:${PORT}, 로그: .mysql/mysqld.log)`);
    await new Promise((r) => setTimeout(r, 500));
  }
  console.error('[db] 30초 안에 켜지지 않았어요. .mysql/mysqld.log 를 확인하세요.');
  process.exit(1);
}

export async function down() {
  if (!(await isOpen())) return console.log('[db] 꺼져 있어요');
  spawnSync(tool('mysqladmin'), ['-h127.0.0.1', `-P${PORT}`, '-uroot', 'shutdown'], { stdio: 'inherit' });
  console.log('[db] 껐어요');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'up') await up();
  else if (cmd === 'down') await down();
  else if (cmd === 'status') console.log((await isOpen()) && ping() ? `[db] 켜져 있어요 (${PORT})` : '[db] 꺼져 있어요');
  else if (cmd === 'sql') process.stdout.write(sql(arg));
  else console.log('사용법: node scripts/mysql.mjs up|down|status|sql "<SQL>"');
}
