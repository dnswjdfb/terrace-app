"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 첫 화면 승부차기 미니 게임.
 * 공을 잡고 골대 쪽으로 끌었다 놓으면 슛. 끈 방향과 거리가 슛 위치가 되고,
 * 키퍼는 공을 차는 순간 무작위로 몸을 날린다. 다섯 번 차서 골 수를 센다.
 * 키보드: 방향키로 조준, Enter·Space로 슛.
 */

const W = 600;
const H = 480;
const SPOT = { x: 300, y: 410 };
const GOAL = { left: 120, right: 480, top: 122, line: 252 };
const POST = 8; // 골대 두께
const KEEPER_HOME = { x: 300, y: 196 };
const REACH = 56; // 키퍼가 손을 뻗어 닿는 거리
const AIM_SCALE = 2.3; // 끈 거리 → 슛 거리
const SHOTS = 5;

type Outcome = "goal" | "save" | "post" | "miss";
type Phase = "ready" | "aiming" | "flying" | "result" | "done";
type Point = { x: number; y: number };
type Dive = { x: number; y: number; rot: number };

const LABEL: Record<Outcome, string> = {
  goal: "GOAL!",
  save: "선방!",
  post: "골대 강타!",
  miss: "빗나갔어요",
};

/** 관중석 점: 서버·클라이언트가 같은 값을 그리도록 고정 시드 */
const CROWD = (() => {
  let s = 7;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const colors = [
    "#e8e8e8",
    "#d43f21",
    "#1f4fa3",
    "#f2c230",
    "#9aa3ad",
    "#ffffff",
  ];
  const dots: { x: number; y: number; c: string; d: number }[] = [];
  for (let row = 0; row < 4; row++) {
    for (let x = 8 + (row % 2) * 9; x < W; x += 18) {
      dots.push({
        x: x + rand() * 4,
        y: 22 + row * 16 + rand() * 3,
        c: colors[Math.floor(rand() * colors.length)],
        d: rand(),
      });
    }
  }
  return dots;
})();

function judge(t: Point, keeper: Dive): Outcome {
  const inX = t.x > GOAL.left + POST && t.x < GOAL.right - POST;
  const inY = t.y > GOAL.top + POST && t.y < GOAL.line;
  const nearPost =
    (Math.abs(t.x - GOAL.left) <= POST + 4 ||
      Math.abs(t.x - GOAL.right) <= POST + 4) &&
    t.y > GOAL.top - 4 &&
    t.y < GOAL.line;
  const nearBar =
    Math.abs(t.y - GOAL.top) <= POST + 4 &&
    t.x > GOAL.left - 4 &&
    t.x < GOAL.right + 4;
  if (nearPost || nearBar) return "post";
  if (!inX || !inY) return "miss";
  return Math.hypot(t.x - keeper.x, t.y - keeper.y) < REACH ? "save" : "goal";
}

/** 키퍼가 몸을 날릴 곳: 좌·우가 가운데보다 자주, 높이는 반반 */
function pickDive(): Dive {
  const r = Math.random();
  const side = r < 0.4 ? -1 : r < 0.8 ? 1 : 0;
  const high = Math.random() < 0.5;
  if (side === 0) return { x: 300, y: high ? 160 : 214, rot: 0 };
  return {
    x: 300 + side * 104,
    y: high ? 158 : 214,
    rot: side * (high ? 58 : 82),
  };
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

export function PenaltyGame() {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragStart = useRef<Point | null>(null);
  const frame = useRef<number>(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const [phase, setPhase] = useState<Phase>("ready");
  const [aim, setAim] = useState<Point | null>(null);
  const [ball, setBall] = useState({ x: SPOT.x, y: SPOT.y, s: 1, r: 0 });
  const [dive, setDive] = useState<Dive | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [results, setResults] = useState<Outcome[]>([]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      clearTimeout(timer.current);
    },
    [],
  );

  const toSvg = (e: { clientX: number; clientY: number }): Point => {
    const svg = svgRef.current!;
    const m = svg.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { x: p.x, y: p.y };
  };

  const targetFrom = (start: Point, now: Point): Point => ({
    x: SPOT.x + (now.x - start.x) * AIM_SCALE,
    y: Math.max(20, SPOT.y + (now.y - start.y) * AIM_SCALE),
  });

  const animate = (
    from: Point,
    to: Point,
    s0: number,
    s1: number,
    ms: number,
    done: () => void,
  ) => {
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = ease(k);
      setBall({
        x: from.x + (to.x - from.x) * e,
        y: from.y + (to.y - from.y) * e - Math.sin(k * Math.PI) * 18,
        s: s0 + (s1 - s0) * e,
        r: k * 540,
      });
      if (k < 1) frame.current = requestAnimationFrame(step);
      else done();
    };
    frame.current = requestAnimationFrame(step);
  };

  const shoot = useCallback(
    (target: Point) => {
      if (phase === "flying" || phase === "result" || phase === "done") return;
      const keeper = pickDive();
      const result = judge(target, keeper);
      setAim(null);
      setPhase("flying");
      // 키퍼는 공이 출발하고 아주 조금 뒤에 반응한다
      timer.current = setTimeout(() => setDive(keeper), 90);

      const hit =
        result === "save"
          ? { x: (target.x + keeper.x) / 2, y: (target.y + keeper.y) / 2 }
          : target;
      animate(SPOT, hit, 1, 0.5, 520, () => {
        const finish = () => {
          setOutcome(result);
          setPhase("result");
          setResults((r) => {
            const next = [...r, result];
            timer.current = setTimeout(() => {
              if (next.length >= SHOTS) {
                setPhase("done");
                return;
              }
              setBall({ x: SPOT.x, y: SPOT.y, s: 1, r: 0 });
              setDive(null);
              setOutcome(null);
              setPhase("ready");
            }, 1400);
            return next;
          });
        };
        if (result === "save" || result === "post") {
          // 막히거나 골대에 맞으면 앞으로 튕겨 나온다
          const away = {
            x: hit.x + (hit.x - 300) * 0.7 + (Math.random() - 0.5) * 60,
            y: 330,
          };
          animate(hit, away, 0.5, 0.75, 420, finish);
        } else {
          finish();
        }
      });
    },
    [phase],
  );

  const restart = () => {
    clearTimeout(timer.current);
    setResults([]);
    setBall({ x: SPOT.x, y: SPOT.y, s: 1, r: 0 });
    setDive(null);
    setOutcome(null);
    setPhase("ready");
  };

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (phase !== "ready") return;
    const p = toSvg(e);
    // 공 근처(아래쪽 절반)에서 시작해야 조준이 된다
    if (p.y < 300) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStart.current = p;
    setPhase("aiming");
    setAim(null);
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (phase !== "aiming" || !dragStart.current) return;
    setAim(targetFrom(dragStart.current, toSvg(e)));
  };
  const onUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (phase !== "aiming" || !dragStart.current) return;
    const start = dragStart.current;
    dragStart.current = null;
    const end = toSvg(e);
    if (start.y - end.y < 25) {
      // 위로 충분히 끌지 않았으면 취소
      setPhase("ready");
      setAim(null);
      return;
    }
    shoot(targetFrom(start, end));
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (phase === "done" && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      restart();
      return;
    }
    if (phase !== "ready" && phase !== "aiming") return;
    const cur = aim ?? { x: 300, y: 170 };
    const moves: Record<string, Point> = {
      ArrowLeft: { x: -20, y: 0 },
      ArrowRight: { x: 20, y: 0 },
      ArrowUp: { x: 0, y: -16 },
      ArrowDown: { x: 0, y: 16 },
    };
    if (moves[e.key]) {
      e.preventDefault();
      setPhase("aiming");
      setAim({ x: cur.x + moves[e.key].x, y: cur.y + moves[e.key].y });
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      shoot(cur);
    }
  };

  const goals = results.filter((r) => r === "goal").length;
  const ballFront =
    !(phase === "flying" || phase === "result") ||
    ball.y > KEEPER_HOME.y + 40 ||
    outcome === "save" ||
    outcome === "post";
  const keeperStyle: React.CSSProperties = {
    transform: dive
      ? `translate(${dive.x - KEEPER_HOME.x}px, ${dive.y - KEEPER_HOME.y}px) rotate(${dive.rot}deg)`
      : "translate(0px, 0px) rotate(0deg)",
    transformOrigin: `${KEEPER_HOME.x}px ${KEEPER_HOME.y}px`,
    transformBox: "view-box",
    transition: dive
      ? "transform 380ms cubic-bezier(0.2, 0.9, 0.3, 1)"
      : "transform 300ms ease",
  };

  return (
    <div className="relative mx-auto w-full max-w-[600px] select-none">
      <div className="mb-3 flex items-center justify-between text-white">
        <p className="text-[13px] font-semibold tracking-wide text-white/80">
          PK CHALLENGE
        </p>
        <ol
          className="flex gap-1.5"
          aria-label={`${SHOTS}번 중 ${results.length}번 슛, ${goals}골`}
        >
          {Array.from({ length: SHOTS }, (_, i) => {
            const r = results[i];
            return (
              <li
                key={i}
                className={`grid h-6 w-6 place-items-center rounded-full border text-[12px] font-bold ${
                  r === "goal"
                    ? "border-[#3ddc84] bg-[#3ddc84] text-ink"
                    : r
                      ? "border-danger bg-danger text-white"
                      : "border-white/40 text-white/40"
                }`}
              >
                {r === "goal" ? "✓" : r ? "✕" : i + 1}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="pk-board block h-auto w-full touch-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-white"
          role="application"
          aria-label="승부차기 게임. 공을 골대 쪽으로 끌었다 놓거나 방향키로 조준하고 Enter로 슛하세요."
          tabIndex={0}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => {
            dragStart.current = null;
            setAim(null);
            if (phase === "aiming") setPhase("ready");
          }}
          onKeyDown={onKey}
          style={{
            cursor:
              phase === "ready"
                ? "grab"
                : phase === "aiming"
                  ? "grabbing"
                  : "default",
          }}
        >
          <defs>
            <linearGradient id="pk-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0b1a2e" />
              <stop offset="1" stopColor="#123a2a" />
            </linearGradient>
            <linearGradient id="pk-grass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1f8a4c" />
              <stop offset="1" stopColor="#14693a" />
            </linearGradient>
            <radialGradient id="pk-light" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#fff8d6" stopOpacity="0.9" />
              <stop offset="1" stopColor="#fff8d6" stopOpacity="0" />
            </radialGradient>
            <pattern
              id="pk-net"
              width="14"
              height="14"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 7h14M7 0v14"
                stroke="#ffffff"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            </pattern>
            <clipPath id="pk-clip">
              <rect width={W} height={H} rx="16" />
            </clipPath>
          </defs>

          <g clipPath="url(#pk-clip)">
            {/* 하늘·관중석·조명 */}
            <rect width={W} height={H} fill="url(#pk-sky)" />
            <rect y="10" width={W} height="72" fill="#0e2236" />
            {CROWD.map((d, i) => (
              <circle
                key={i}
                cx={d.x}
                cy={d.y}
                r="4.2"
                fill={d.c}
                className="pk-crowd"
                style={{ animationDelay: `${d.d * -2}s` }}
              />
            ))}
            <circle cx="40" cy="6" r="46" fill="url(#pk-light)" />
            <circle cx="560" cy="6" r="46" fill="url(#pk-light)" />

            {/* 광고판 */}
            <rect y="84" width={W} height="20" fill="#111" />
            <text
              x={W / 2}
              y="99"
              textAnchor="middle"
              fill="#fff"
              fontSize="13"
              fontWeight="800"
              letterSpacing="6"
              opacity="0.85"
            >
              TERRACE · NEW SEASON 26/27 · TERRACE
            </text>

            {/* 잔디 */}
            <rect y="104" width={W} height={H - 104} fill="url(#pk-grass)" />
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                y={104 + i * 80}
                width={W}
                height="40"
                fill="#ffffff"
                opacity="0.045"
              />
            ))}
            {/* 페널티 박스(원근) */}
            <path
              d={`M60 ${GOAL.line} L540 ${GOAL.line} L600 ${H - 10} M60 ${GOAL.line} L0 ${H - 10}`}
              stroke="#fff"
              strokeOpacity="0.55"
              strokeWidth="3"
              fill="none"
            />
            <path
              d={`M180 ${GOAL.line} L160 300 L440 300 L420 ${GOAL.line}`}
              stroke="#fff"
              strokeOpacity="0.55"
              strokeWidth="3"
              fill="none"
            />
            <ellipse
              cx={SPOT.x}
              cy={SPOT.y + 6}
              rx="7"
              ry="3"
              fill="#fff"
              opacity="0.8"
            />

            {/* 골대와 그물 */}
            <g className={outcome === "goal" ? "pk-net-shake" : undefined}>
              <rect
                x={GOAL.left}
                y={GOAL.top}
                width={GOAL.right - GOAL.left}
                height={GOAL.line - GOAL.top}
                fill="#0b2a1c"
                opacity="0.55"
              />
              <rect
                x={GOAL.left}
                y={GOAL.top}
                width={GOAL.right - GOAL.left}
                height={GOAL.line - GOAL.top}
                fill="url(#pk-net)"
              />
            </g>
            <path
              d={`M${GOAL.left} ${GOAL.line} V${GOAL.top} H${GOAL.right} V${GOAL.line}`}
              stroke="#fff"
              strokeWidth={POST}
              fill="none"
              strokeLinejoin="round"
            />

            {/* 공이 골대 안쪽에 있을 때는 키퍼 뒤에 그린다 */}
            {!ballFront && <Ball {...ball} />}

            {/* 키퍼 */}
            <g style={keeperStyle}>
              <g className={dive ? undefined : "pk-keeper-idle"}>
                <Keeper diving={!!dive} />
              </g>
            </g>

            {/* 조준선 */}
            {aim && (
              <g pointerEvents="none">
                <line
                  x1={SPOT.x}
                  y1={SPOT.y}
                  x2={aim.x}
                  y2={aim.y}
                  stroke="#fff"
                  strokeWidth="3"
                  strokeDasharray="2 10"
                  strokeLinecap="round"
                  opacity="0.9"
                />
                <circle
                  cx={aim.x}
                  cy={aim.y}
                  r="14"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2.5"
                />
                <circle cx={aim.x} cy={aim.y} r="3" fill="#fff" />
              </g>
            )}

            {ballFront && <Ball {...ball} />}

            {/* 결과 */}
            {outcome && (
              <g pointerEvents="none">
                {outcome === "goal" &&
                  Array.from({ length: 18 }, (_, i) => (
                    <rect
                      key={i}
                      x={300 + Math.cos(i) * 20}
                      y={200}
                      width="8"
                      height="12"
                      rx="2"
                      fill={["#f2c230", "#3ddc84", "#ffffff", "#d43f21"][i % 4]}
                      className="pk-confetti"
                      style={
                        {
                          "--dx": `${Math.cos(i * 1.7) * 220}px`,
                          "--dy": `${-60 - (i % 5) * 30}px`,
                          "--r": `${i * 47}deg`,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                <text
                  x={W / 2}
                  y="330"
                  textAnchor="middle"
                  className="pk-pop headline"
                  fontSize={outcome === "goal" ? 84 : 56}
                  fill={outcome === "goal" ? "#ffffff" : "#ffd9cf"}
                  stroke="#0b1a2e"
                  strokeWidth="6"
                  paintOrder="stroke"
                >
                  {LABEL[outcome]}
                </text>
              </g>
            )}

            {phase === "ready" && results.length === 0 && (
              <g pointerEvents="none" className="pk-hint">
                <path
                  d={`M${SPOT.x} ${SPOT.y - 40} v-56 m-12 14 l12 -14 l12 14`}
                  stroke="#fff"
                  strokeWidth="4"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}
          </g>
        </svg>
        {phase === "done" && (
          <div className="absolute inset-0 grid place-items-center rounded-2xl bg-[#0b1a2e]/90 text-center text-white backdrop-blur-[2px]">
            <div className="px-6">
              <p className="text-[13px] font-semibold tracking-wide text-white/70">
                FULL TIME
              </p>
              <p className="headline mt-2 text-[72px] leading-none">
                {goals} / {SHOTS}
              </p>
              <p className="mt-3 text-[16px]">
                {goals === SHOTS
                  ? "완벽해요! 전설의 키커."
                  : goals >= 3
                    ? "승부차기 승리! 침착했어요."
                    : "키퍼의 날이었네요. 한 번 더?"}
              </p>
              {goals >= 4 && (
                <p className="mt-2 text-[14px] text-white/80">
                  기념으로 첫 주문 10% 할인 코드{" "}
                  <b className="text-white">WELCOME10</b>
                </p>
              )}
              <button
                type="button"
                onClick={restart}
                className="mt-6 rounded-full bg-white px-7 py-3 text-[15px] font-semibold text-ink hover:bg-white/85"
              >
                다시 차기
              </button>
            </div>
          </div>
        )}
      </div>

      <p
        className="mt-3 text-center text-[13px] text-white/70"
        aria-live="polite"
      >
        {phase === "done"
          ? `${SHOTS}번 중 ${goals}골!`
          : outcome
            ? LABEL[outcome]
            : "공을 잡고 골대 쪽으로 끌었다 놓으면 슛! (키보드: 방향키 + Enter)"}
      </p>
    </div>
  );
}

function Ball({ x, y, s, r }: { x: number; y: number; s: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} pointerEvents="none">
      <ellipse cx="0" cy="22" rx="18" ry="5" fill="#000" opacity={0.25 * s} />
      <g transform={`rotate(${r})`}>
        <circle r="20" fill="#fff" stroke="#1a1a1a" strokeWidth="1.5" />
        <path
          d="M0 -7 L6.7 -2.2 L4.1 5.7 L-4.1 5.7 L-6.7 -2.2Z"
          fill="#1a1a1a"
        />
        <path
          d="M0 -7 V-19 M6.7 -2.2 L17.5 -6 M4.1 5.7 L11 16 M-4.1 5.7 L-11 16 M-6.7 -2.2 L-17.5 -6"
          stroke="#1a1a1a"
          strokeWidth="1.5"
        />
        <path
          d="M-6 -19 L0 -20 L6 -19 L4 -14 L-4 -14Z M17 -10 L19.5 -2 L16 4 L14 -3Z M-17 -10 L-19.5 -2 L-16 4 L-14 -3Z"
          fill="#1a1a1a"
          opacity="0.85"
        />
      </g>
    </g>
  );
}

/** 동글동글한 키퍼. 기준점은 KEEPER_HOME(몸통 가운데) */
function Keeper({ diving }: { diving: boolean }) {
  const { x, y } = KEEPER_HOME;
  const arm = diving ? -48 : -10;
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* 다리 */}
      <rect x="-15" y="22" width="11" height="30" rx="5.5" fill="#1b1b1b" />
      <rect x="4" y="22" width="11" height="30" rx="5.5" fill="#1b1b1b" />
      <ellipse cx="-10" cy="53" rx="9" ry="5" fill="#f2c230" />
      <ellipse cx="10" cy="53" rx="9" ry="5" fill="#f2c230" />
      {/* 팔 */}
      <g transform={`rotate(${arm} -22 -10)`}>
        <rect x="-50" y="-16" width="30" height="12" rx="6" fill="#ff8a3d" />
        <circle
          cx="-52"
          cy="-10"
          r="10"
          fill="#fff"
          stroke="#1b1b1b"
          strokeWidth="2"
        />
      </g>
      <g transform={`rotate(${-arm} 22 -10)`}>
        <rect x="20" y="-16" width="30" height="12" rx="6" fill="#ff8a3d" />
        <circle
          cx="52"
          cy="-10"
          r="10"
          fill="#fff"
          stroke="#1b1b1b"
          strokeWidth="2"
        />
      </g>
      {/* 몸통(형광 키퍼 유니폼) */}
      <rect x="-24" y="-22" width="48" height="50" rx="18" fill="#ff8a3d" />
      <text
        x="0"
        y="14"
        textAnchor="middle"
        fontSize="20"
        fontWeight="900"
        fill="#1b1b1b"
        opacity="0.8"
      >
        1
      </text>
      {/* 머리 */}
      <circle cx="0" cy="-42" r="22" fill="#f5c9a3" />
      <path
        d="M-22 -46 a22 22 0 0 1 44 0 q-8 -8 -22 -8 t-22 8z"
        fill="#3b2a20"
      />
      <g className="pk-blink">
        <ellipse cx="-8" cy="-41" rx="3" ry="3.6" fill="#1b1b1b" />
        <ellipse cx="8" cy="-41" rx="3" ry="3.6" fill="#1b1b1b" />
      </g>
      <circle cx="-14" cy="-33" r="3.5" fill="#ff8f8f" opacity="0.55" />
      <circle cx="14" cy="-33" r="3.5" fill="#ff8f8f" opacity="0.55" />
      {diving ? (
        <ellipse cx="0" cy="-30" rx="4" ry="4.5" fill="#1b1b1b" />
      ) : (
        <path
          d="M-5 -32 q5 4 10 0"
          stroke="#1b1b1b"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}
