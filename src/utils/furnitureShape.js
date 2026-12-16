// 3D 모델(GLB)이 없는 가구를 종류별 기본 모양으로 만든다. 화면과 분리해서 테스트한다.
// 상품의 종류(소파·테이블 등)와 이름에 든 말(원형, 코너, 3단 …)로 모양을 고르고, 옵션의 실제 규격(mm)에 꼭 맞춘다.
// 실제 상품의 모양이 아니라 "이 종류는 대략 이렇게 생겼다"는 모형이다. 아는 종류가 아니면 null → 화면은 사진 상자를 보여 준다.
//
// 좌표: 바닥 한가운데가 (0, 0, 0), x는 오른쪽, y는 위, z는 앞쪽(등받이·머리판은 -z). 길이는 mm.
// 부품: { shape, tone, ... }
//   box     size, at(한가운데), round(모서리 둥글기), tilt(앞뒤로 기울인 각도, 도)
//   disc    size, at, round           타원 기둥
//   pill    size, at, round           양 끝이 둥근 판
//   quarter size, at                  뒤쪽 왼쪽 모서리에 붙는 1/4 원판
//   arch    size, at, round, rise     윗모서리가 둥근 판 (rise = 둥근 부분의 높이)
//   wrap    size, at, round, t        뒤를 감싸는 U자 벽 (t = 두께)
//   rod     from, to, r, r2           두 점을 잇는 막대 (r2 = 끝쪽 반지름)

const box = (w, h, d, x, y, z, tone = 'main', extra) => ({ shape: 'box', size: [w, h, d], at: [x, y + h / 2, z], tone, ...extra }) // y는 아랫면
const solid = (shape, w, h, d, x, y, z, tone = 'main', extra) => ({ ...box(w, h, d, x, y, z, tone, extra), shape })
const rod = (from, to, r, tone = 'frame', r2 = r) => ({ shape: 'rod', from, to, r, r2, tone })
const range = (n) => Array.from({ length: n }, (_, i) => i)
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
/** 가로 w를 n칸으로 나눈 칸의 너비와 가운데 위치 */
const split = (w, n, gap = 0) => range(n).map((i) => [(w - gap * (n - 1)) / n, -w / 2 + (w - gap * (n - 1)) / n / 2 + i * ((w + gap) / n)])
const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]]

const squareLegs = (w, d, h, t, tone = 'frame', inset = 0) => corners.map(([sx, sz]) => box(t, h, t, sx * (w / 2 - t / 2 - inset), 0, sz * (d / 2 - t / 2 - inset), tone))
// 바닥 쪽이 바깥으로 벌어진 둥근 다리
const splayLegs = (w, d, h, r, { tone = 'frame', inset = 0.14, count = 4 } = {}) => {
  const places = count === 3 ? [[0, 1], [-0.87, -0.5], [0.87, -0.5]] : corners
  return places.map(([sx, sz]) => {
    const [x, z] = [sx * (w / 2 - r), sz * (d / 2 - r)]
    return rod([x, 0, z], [x * (1 - inset * 2), h, z * (1 - inset * 2)], r * 0.7, tone, r)
  })
}

// ── 소파 ──────────────────────────────────────────────
function sofa({ w, h, d, has }) {
  const seats = w < 1100 ? 1 : w < 1950 ? 2 : 3
  const seatTop = clamp(h * 0.54, 330, 440)

  if (has('데이베드')) {
    return [
      ...squareLegs(w, d, h * 0.5, 50), box(w, 70, d, 0, h * 0.26, 0, 'frame'),
      ...[-1, 1].map((s) => box(50, h * 0.5, 50, s * (w / 2 - 25), h * 0.5, -d / 2 + 25, 'frame')), box(w, 45, 45, 0, h - 45, -d / 2 + 23, 'frame'),
      box(50, 45, d, -w / 2 + 25, h * 0.75, 0, 'frame'), box(50, 45, d, w / 2 - 25, h * 0.75, 0, 'frame'),
      ...[-1, 1].map((s) => box(50, h * 0.28, 50, s * (w / 2 - 25), h * 0.48, d / 2 - 25, 'frame')),
      box(w - 110, h * 0.25, d - 70, 0, h * 0.37, 10, 'main', { round: 45 }),
      rod([w / 2 - 150, h * 0.62 + 85, -d / 2 + 90], [w / 2 - 150, h * 0.62 + 85, d / 2 - 60], 85, 'main'),
    ]
  }
  if (has('쉘', '라운드', '곡선', '벨벳')) {
    const legs = has('라운드') ? 25 : 110
    const t = clamp(d * 0.2, 130, 220)
    return [
      ...(legs > 50 ? splayLegs(w * 0.8, d * 0.75, legs, 20, { inset: 0.04 }) : [solid('disc', w * 0.9, legs, d * 0.85, 0, 0, 0, 'dark')]),
      solid('wrap', w, h * 0.72 - legs, d * 0.86, 0, legs, -d * 0.07, 'main', { t, round: 50 }),
      solid('wrap', w * 0.93, h * 0.5, d * 0.62, 0, h * 0.5, -d * 0.19, 'main', { t, round: 55 }),
      solid('disc', w - t, seatTop - legs - 110, d * 0.96, 0, legs, d * 0.02, 'main', { round: 40 }),
      ...split(w - t * 1.5, Math.min(seats, 2), 8).map(([cw, x]) => box(cw, 130, d * 0.68, x, seatTop - 125, d * 0.06, 'main', { round: 55 })),
    ]
  }
  if (has('프레임')) {
    const side = w / 2 - 35
    return [
      ...corners.map(([sx, sz]) => box(55, sz > 0 ? h * 0.66 : h * 0.76, 55, sx * side, 0, sz * (d / 2 - 28), 'frame')),
      ...[-1, 1].flatMap((s) => [
        box(70, 35, d, s * side, h * 0.68, 0, 'frame', { round: 12 }),
        ...(has('라탄') ? [box(20, h * 0.36, d - 110, s * side, h * 0.32, 0, 'rattan')] : []),
      ]),
      box(w - 70, 80, d - 60, 0, h * 0.25, 0, 'frame'),
      ...split(w - 130, seats, 10).flatMap(([cw, x]) => [
        box(cw, 140, d * 0.8, x, h * 0.35, d * 0.08, 'main', { round: 45 }),
        box(cw, h * 0.6, 150, x, h * 0.4, -d / 2 + 95, 'main', { round: 50 }),
      ]),
    ]
  }

  const low = has('모듈', '로우', '커버', '샤무드', '코너') || w < 1000
  const legs = low ? 25 : 110
  const armless = has('소파베드', '암리스') || (w < 1000 && !has('모듈'))
  const arm = armless ? 0 : clamp(w * 0.085, 110, 190)
  const armTop = has('체스터') ? h * 0.97 : h * (low ? 0.76 : 0.72)
  const back = clamp(d * 0.24, 170, 240)
  const oneArm = w < 1000 && !armless // 모듈 1인: 팔걸이가 한쪽에만
  const main = has('코너') ? Math.min(d * 0.6, 980) : d // 코너 소파는 오른쪽 한 칸만 앞으로 길다
  const mz = -(d - main) / 2
  const inner = w - arm * (oneArm ? 1 : 2)
  const ix = oneArm ? arm / 2 : 0
  const places = split(inner, has('소파베드') ? 1 : seats, 8)
  const cushionBottom = seatTop - 150
  return [
    ...(low ? [box(w - 60, legs, main - 60, 0, 0, mz, 'dark')] : squareLegs(w, main, legs, 50, 'frame', 35)),
    box(w, cushionBottom - legs, main, 0, legs, mz, 'main', { round: 25 }),
    box(w - (arm ? 30 : 0), h * 0.9 - legs, back * 0.55, 0, legs, -d / 2 + back * 0.275, 'main', { round: 35 }),
    ...(arm ? [-1, 1].slice(0, oneArm ? 1 : 2).flatMap((s) => (has('체스터', '커버')
      ? [box(arm * 0.8, armTop - legs - arm * 0.4, main, s * (w / 2 - arm * 0.5), legs, mz, 'main', { round: 25 }),
        rod([s * (w / 2 - arm / 2), armTop - arm / 2, mz - main / 2], [s * (w / 2 - arm / 2), armTop - arm / 2, mz + main / 2], arm / 2, 'main')]
      : [box(arm, armTop - legs, main, s * (w / 2 - arm / 2), legs, mz, 'main', { round: has('샤무드') ? 70 : 35 })])) : []),
    ...places.map(([cw, x], i) => {
      const long = has('코너') && i === places.length - 1
      const depth = (long ? d : main) - back * 0.75
      return box(cw, 155, depth, x + ix, cushionBottom, -d / 2 + back * 0.75 + depth / 2, 'main', { round: 45 })
    }),
    ...(has('코너') ? [box(places.at(-1)[0] + arm, cushionBottom - legs, d - main, w / 2 - (places.at(-1)[0] + arm) / 2, legs, mz + main / 2 + (d - main) / 2, 'main', { round: 25 })] : []),
    // 등 쿠션. 퀼팅은 세로로 잘게 나눈다
    ...(has('퀼팅') ? split(inner, Math.round(inner / 130), 2) : places).map(([cw, x]) =>
      box(cw, h - seatTop + 20, back * 0.8, x + ix, seatTop - 20, -d / 2 + back * 0.8, 'main', { round: has('퀼팅') ? 30 : 60 })),
  ]
}

// ── 테이블 ────────────────────────────────────────────
function table({ w, h, d, has, name }) {
  if (has('서랍장')) return storage({ w, h, d, has, name })
  if (has('큐브')) return [box(w, h, d, 0, 0, 0, 'main', { round: 12 })]
  const square = Math.abs(w - d) < w * 0.15
  const round = (has('원형', '라운드', '네스팅', '라탄') && square) || has('타원')
  const thick = clamp(h * 0.05, 18, 40)
  const top = (t = thick, tone = 'main') => solid(has('타원', '화장대') ? 'pill' : round ? 'disc' : 'box', w, t, d, 0, h - t, 0, tone, { round: 8 })
  const under = h - thick

  if (has('네스팅')) {
    const [big, small] = [w * 0.74, w * 0.58]
    return [[big, h, -(w - big) / 2, -(d - big) / 2], [small, h * 0.8, (w - small) / 2, (d - small) / 2]].flatMap(([s, th, x, z]) => [
      solid('disc', s, 22, s, x, th - 22, z, 'main', { round: 8 }),
      ...splayLegs(s * 0.86, s * 0.86, th - 22, 15, { count: 3, inset: 0.03 }).map((l) => ({ ...l, from: [l.from[0] + x, 0, l.from[2] + z], to: [l.to[0] + x, l.to[1], l.to[2] + z] })),
    ])
  }
  if (has('유리')) {
    const t = 35
    return [box(w, 12, d, 0, h - 12, 0, 'glass'), ...squareLegs(w, d, h - 12, t, 'metal'),
      ...[-1, 1].flatMap((s) => [box(w, t * 0.8, t, 0, h - 12 - t * 0.8, s * (d / 2 - t / 2), 'metal'), box(t, t * 0.8, d, s * (w / 2 - t / 2), h - 12 - t * 0.8, 0, 'metal')])]
  }
  if (has('라탄')) return [top(), solid('disc', w * 0.95, h * 0.72, d * 0.95, 0, h * 0.14, 0, 'rattan'), solid('disc', w * 0.98, 25, d * 0.98, 0, h * 0.12, 0, 'frame'), ...splayLegs(w * 0.64, d * 0.64, h * 0.14, 22, { inset: 0 })]
  if (has('트레이')) {
    const [x, z] = [w * 0.38, d * 0.3]
    return [solid('disc', w, 10, d, 0, h - 35, 0), solid('wrap', w, 35, d, 0, h - 35, 0, 'main', { t: 8, ring: true }),
      ...[-1, 1].flatMap((s) => [rod([s * x, 0, -z], [s * x * 0.75, h - 35, z], 9, 'main'), rod([s * x, 0, z], [s * x * 0.75, h - 35, -z], 9, 'main')]),
      rod([-x, 60, z * 0.85], [x, 60, z * 0.85], 7, 'main'), rod([-x, 60, -z * 0.85], [x, 60, -z * 0.85], 7, 'main')]
  }
  if (has('보조')) return [box(w, 18, d, 0, h - 18, 0, 'main', { round: 8 }), box(w * 0.85, 18, d, w * 0.075, 0, 0, 'main', { round: 8 }), rod([w * 0.4, 10, 0], [w * 0.4, h - 10, 0], 17, 'main')]
  if (has('라임스톤', '석재')) return [top(h * 0.3), ...[[0, 0.27], [-0.25, -0.16], [0.25, -0.16]].map(([x, z]) => solid('disc', w * 0.24, h * 0.72, w * 0.24, x * w, 0, z * d))]
  if (has('원형') && has('식탁')) { // 가운데 기둥 하나, 세로 홈
    const r = w * 0.22
    return [top(), solid('disc', r * 2, under, r * 2, 0, 0, 0), ...range(36).map((i) => {
      const [x, z] = [Math.cos((i * Math.PI) / 18) * r, Math.sin((i * Math.PI) / 18) * r]
      return rod([x, 0, z], [x, under, z], r * 0.08, 'main')
    })]
  }
  if (has('타원', '미니멀데스크')) return [top(), ...[-1, 1].map((s) => box(has('타원') ? 60 : 35, under, d * (has('타원') ? 0.6 : 0.94), s * (w / 2 - (has('타원') ? w * 0.16 : 45)), 0, 0))]
  if (has('스틸', '철제', '세라믹')) {
    const t = 45
    return [top(thick, has('세라믹') ? 'main' : 'wood'), ...[-1, 1].flatMap((s) => {
      const x = s * (w / 2 - w * 0.1)
      return [...[-1, 1].map((z) => box(t, under, t, x, 0, z * (d * 0.42 - t / 2), 'metal')), box(t, t * 0.7, d * 0.84, x, 0, 0, 'metal'), box(t, t * 0.7, d * 0.84, x, under - t * 0.7, 0, 'metal')]
    })]
  }
  if (has('드롭리프')) return [top(), box(20, h * 0.5, d * 0.96, -w / 2 + 10, under - h * 0.5, 0), ...squareLegs(w * 0.66, d * 0.8, under, 45), box(w * 0.6, 60, 22, 0, 90, 0, 'frame'), box(w * 0.64, 70, d * 0.74, 0, under - 70, 0, 'frame')]
  if (round && h >= 450 && w < 600) return [top(), ...splayLegs(w * 0.84, d * 0.84, under, 11, { count: 3, inset: 0.1, tone: has('대리석') ? 'metal' : 'frame' })]
  if (has('좌식')) return [top(h * 0.17), ...squareLegs(w, d, h * 0.83, w * 0.11, 'main', 15)]
  if (round) return [top(), solid('disc', w * 0.78, 55, d * 0.78, 0, under - 55, 0, 'frame'), ...splayLegs(w * 0.66, d * 0.66, under, 30, { inset: 0.04 })]

  const leg = has('콘솔', '화장대') ? 34 : clamp(w * 0.045, 40, 70)
  const drawer = has('서랍', '화장대')
  const apron = drawer ? 110 : 70
  return [
    top(), solid(has('화장대') ? 'pill' : 'box', w * 0.94, apron, d * 0.9, 0, under - apron, 0, has('화장대') ? 'main' : 'frame'),
    ...(has('화장대', '콘솔') ? splayLegs(w * 0.88, d * 0.8, under, leg / 2, { inset: 0.03 }) : squareLegs(w * 0.96, d * 0.94, under, leg)),
    ...(drawer ? [box(w * 0.5, apron - 24, 12, 0, under - apron + 12, d * 0.45, 'main'), ...knob(0, under - apron / 2, d * 0.45 + 12)] : []),
  ]
}

// ── 수납장 ────────────────────────────────────────────
const knob = (x, y, z) => [box(24, 24, 16, x, y - 12, z + 8, 'handle', { round: 6 })]

function storage({ w, h, d, has, name }) {
  const board = clamp(w * 0.03, 16, 28)
  const steps = Number(/(\d)단/.exec(name)?.[1]) || 0

  if (has('트롤리')) {
    const r = 12
    const rows = [0.14, 0.5, 0.84]
    return [
      ...rows.flatMap((y) => [box(w - 2 * r, 12, d - 2 * r, 0, h * y, 0), ...[-1, 1].map((s) => box(w - 2 * r, 45, 8, 0, h * y, s * (d / 2 - r - 4))), ...[-1, 1].map((s) => box(8, 45, d - 2 * r, s * (w / 2 - r - 4), h * y, 0))]),
      ...[-1, 1].flatMap((s) => { const x = s * (w / 2 - r); return [...[-1, 1].map((z) => rod([x, 50, z * (d / 2 - r)], [x, h - r, z * (d / 2 - r)], r, 'main')), rod([x, h - r, -d / 2 + r], [x, h - r, d / 2 - r], r, 'main')] }),
      ...corners.map(([x, z]) => rod([x * (w / 2 - r) - 10, 26, z * (d / 2 - 30)], [x * (w / 2 - r) + 10, 26, z * (d / 2 - 30)], 26, 'dark')),
    ]
  }
  if (has('코너')) {
    const t = 40
    return [...[0.14, 0.52, 0.92].map((y) => solid('quarter', w, 25, d, 0, h * y, 0)), box(t, h, t, -w / 2 + t / 2, 0, -d / 2 + t / 2), box(t, h, t, w / 2 - t / 2, 0, -d / 2 + t / 2), box(t, h, t, -w / 2 + t / 2, 0, d / 2 - t / 2)]
  }
  if (has('사다리')) {
    const t = 45
    return [...range(steps || 4).map((i) => box(w, 28, d - 30, 0, h * (0.16 + (0.72 * i) / ((steps || 4) - 1)), 0)), ...corners.map(([x, z]) => box(t, h, t, x * w * 0.36, 0, z * (d / 2 - t / 2)))]
  }
  if (has('선반')) {
    const n = steps || clamp(Math.round(h / 400), 2, 6)
    return [...range(n).map((i) => box(w - 20, 22, d - 20, 0, h * (0.1 + (0.86 * i) / (n - 1)), 0)), ...squareLegs(w, d, h, 22, 'main')]
  }
  if (has('라운드', '원형')) {
    return [solid('disc', w * 0.9, 30, d * 0.9, 0, 0, 0, 'dark'), solid('disc', w, h - 60, d - 24, 0, 30, -4), solid('disc', w, 30, d, 0, h - 30, 0, 'main', { round: 10 }),
      box(6, h - 90, 8, -w * 0.2, 45, d * 0.47 - 12, 'inside'), ...knob(w * 0.1, h * 0.5, d / 2 - 20)]
  }

  const foot = has('레코드') ? 40 : has('캐비닛', 'TV', '책장', '4단') ? 30 : clamp(h * 0.14, 45, 130)
  const bodyH = h - foot
  const bodyD = d - 34 // 앞에 문(18) + 손잡이(16)
  const z = -17
  const front = z + bodyD / 2 + 9
  const inner = w - 2 * board
  const shell = [ // 앞이 뚫린 몸통
    box(w, board, bodyD, 0, h - board, z), box(w, board, bodyD, 0, foot, z), box(inner, bodyH - 2 * board, 10, 0, foot + board, z - bodyD / 2 + 5, 'inside'),
    ...[-1, 1].map((s) => box(board, bodyH - 2 * board, bodyD, s * (w / 2 - board / 2), foot + board, z)),
  ]
  const feet = foot <= 40 ? [box(w - 40, foot, bodyD - 40, 0, 0, z, 'dark')] : squareLegs(w - 30, bodyD - 30, foot, 38).map((p) => ({ ...p, at: [p.at[0], p.at[1], p.at[2] + z] }))
  const shelf = (y) => box(inner, board * 0.8, bodyD - 20, 0, y, z)
  const doors = (from, to, count, tone = 'main') => split(inner, count, 6).flatMap(([cw, x], i) => {
    const high = to - from
    const grip = count === 1 ? x + cw / 2 - 35 : x + (i % 2 ? -1 : 1) * (cw / 2 - 30)
    const edge = clamp(cw * 0.1, 22, 55)
    const framed = [...[-1, 1].map((s) => box(edge, high, 18, x + s * (cw / 2 - edge / 2), from, front)), box(cw, edge, 18, x, from, front), box(cw, edge, 18, x, to - edge, front)]
    const handle = box(12, clamp(high * 0.18, 40, 160), 16, grip, from + high * 0.55, front + 17, 'handle')
    if (tone !== 'main') return [...framed, box(cw - 2 * edge, high - 2 * edge, 6, x, from + edge, front, tone), handle]
    const ribs = has('리브드', '슬랫', '슬라이딩') ? split(cw, Math.round(cw / 30), 10).map(([rw, rx]) => box(rw, high, 8, x + rx, from, front + 5)) : []
    return [box(cw, high, ribs.length ? 10 : 18, x, from, front - (ribs.length ? 4 : 0)), ...ribs, handle]
  })
  const drawers = (from, to, n) => range(n).flatMap((i) => {
    const high = (to - from - 6 * (n - 1)) / n
    const y = from + i * (high + 6)
    return [box(inner, high, 18, 0, y, front), box(clamp(inner * 0.22, 60, 200), 12, 16, 0, y + high * 0.72, front + 17, 'handle')]
  })
  const [bottom, ceiling] = [foot + board, h - board]
  const filled = [...feet, box(w, bodyH, bodyD, 0, foot, z, 'main', { round: 6 })]

  if (has('유리', '글라스')) return [...feet, ...shell, ...range(clamp(Math.round(bodyH / 400), 1, 5)).map((i, _, all) => shelf(bottom + ((ceiling - bottom) * (i + 1)) / (all.length + 1))), ...doors(bottom, ceiling, w > 700 ? 2 : 1, 'glass')]
  if (has('책장')) {
    const low = has('수납') ? foot + bodyH * 0.36 : bottom
    const rows = clamp(Math.round((ceiling - low) / 350), 2, 5)
    return [...feet, ...shell, shelf(low), ...range(rows - 1).map((i) => shelf(low + ((ceiling - low) * (i + 1)) / rows)), ...(has('수납') ? doors(bottom, low, 2) : [])]
  }
  if (has('레코드', '큐브')) {
    const cell = (ceiling - bottom) / 2
    return [...feet, ...shell, shelf(bottom + cell), box(board, ceiling - bottom, bodyD - 20, 0, bottom, z)]
  }
  if (has('협탁')) return [...feet, ...shell, shelf(foot + bodyH * 0.62), ...drawers(foot + bodyH * 0.62 + board, ceiling, 1)]
  if (has('서랍') || (steps && has('철제'))) {
    return [...filled.slice(0, -1), box(w, bodyH, bodyD, 0, foot, z), ...drawers(bottom, ceiling, steps || clamp(Math.round(h / (w < 800 ? 240 : 370)), 2, 6))]
  }
  return [...filled, box(inner, bodyH - 2 * board, 4, 0, bottom, z + bodyD / 2, 'inside'), ...doors(bottom, ceiling, 2, has('라탄') ? 'rattan' : 'main')]
}

// ── 침대 ──────────────────────────────────────────────
function bed({ w, h, d, has }) {
  const fabric = has('패브릭', '부클', '토퍼', '린넨')
  const low = has('로우', '마루', '플랫폼') && !fabric
  const headD = fabric ? 130 : 50
  const base = low ? 190 : clamp(h * 0.34, 240, 330) // 매트리스를 받치는 높이
  const mat = { w: w - (low ? 160 : fabric ? 70 : 60), d: d - headD - (low ? 90 : 50), h: low ? 180 : 210 }
  const matZ = -d / 2 + headD + mat.d / 2
  const pillows = w >= 1400 ? split(mat.w * 0.9, 2, 40) : [[Math.min(mat.w * 0.75, 700), 0]]
  const bedding = [
    box(mat.w, mat.h, mat.d, 0, base - 20, matZ, 'soft', { round: 50 }),
    box(mat.w + 24, mat.h * 0.72, mat.d * 0.66, 0, base - 20 + mat.h * 0.34, matZ + mat.d * 0.17 - 2, 'blanket', { round: 45 }),
    ...pillows.map(([pw, x]) => box(pw, 110, 400, x, base - 25 + mat.h, -d / 2 + headD + 230, 'soft', { round: 50 })),
  ]
  const hz = -d / 2 + headD / 2

  if (has('데이베드')) { // 긴 쪽 벽에 붙이는 침대: 왼쪽 긴 면과 양 끝에 난간
    const t = 45
    const bars = (n, at) => range(n).map((i) => rod(at((i + 0.5) / n, base), at((i + 0.5) / n, h - t), 10, 'main'))
    return [
      ...squareLegs(w, d, h, t, 'main'), box(w, 130, d, 0, base - 130, 0), box(t, t, d, -w / 2 + t / 2, h - t, 0), ...[-1, 1].map((s) => box(w, t, t, 0, h - t, s * (d / 2 - t / 2))),
      ...bars(20, (p, y) => [-w / 2 + t / 2, y, (p - 0.5) * d]), ...[-1, 1].flatMap((s) => bars(9, (p, y) => [(p - 0.5) * w, y, s * (d / 2 - t / 2)])),
      box(w - 2 * t, 190, d - 2 * t, 0, base, 0, 'soft', { round: 45 }),
    ]
  }

  const post = 60
  const spindles = (n) => range(n).map((i) => { const x = ((i + 0.5) / n - 0.5) * (w - 2 * post); return rod([x, base, hz], [x, h - 45, hz], 10, 'main') })
  const posts = (top = h) => [-1, 1].map((s) => box(post, top, headD, s * (w / 2 - post / 2), 0, hz))
  const panel = (extra = {}) => box(w, h - (fabric ? 30 : base - 60), headD, 0, fabric ? 30 : base - 60, hz, 'main', { round: fabric ? 50 : 10, ...extra })
  const arch = (rise) => solid('arch', w, h - (fabric ? 30 : base - 60), headD, 0, fabric ? 30 : base - 60, hz, 'main', { round: fabric ? 45 : 8, rise })

  let head
  if (has('캐노피')) {
    head = [...squareLegs(w, d, h, post, 'main'), ...[-1, 1].flatMap((s) => [box(w, post * 0.8, post, 0, h - post * 0.8, s * (d / 2 - post / 2)), box(post, post * 0.8, d, s * (w / 2 - post / 2), h - post * 0.8, 0)]), box(w - 2 * post, 420, 30, 0, base, hz)]
  } else if (has('스핀들')) head = [...posts(), box(w, 40, headD, 0, h - 40, hz, 'main', { round: 15 }), ...spindles(Math.round(w / 130))]
  else if (has('슬랫')) head = [...posts(), box(w, 45, headD, 0, h - 45, hz), ...split(w - 2 * post, Math.round(w / 85), 45).map(([sw, x]) => box(sw, h - base, 22, x, base - 20, hz))]
  else if (has('포스트')) head = [...posts(), box(w, 70, 30, 0, h - 70, hz), box(w, 70, 30, 0, h - 250, hz)]
  else if (has('리브드')) head = [panel({ size: [w, h - base + 60, 24], at: [0, (h + base - 60) / 2, -d / 2 + 12] }), ...range(Math.round((h - base) / 45)).map((i, _, all) => box(w, (h - base) / all.length - 10, 28, 0, base + (i * (h - base)) / all.length + 10, -d / 2 + 36))]
  else if (has('라탄')) head = [...posts(), box(w, 60, headD, 0, h - 60, hz), box(50, h - base, headD, 0, base, hz), box(w - 2 * post, h - base - 60, 14, 0, base, hz, 'rattan')]
  else if (has('아치', '곡선', '토퍼') || (has('샌드') && fabric)) head = [arch(fabric ? Math.min(h * 0.45, w * 0.45) : h * 0.16)]
  else if (has('라운드', '패널')) head = [arch(h * 0.12)]
  else if (fabric && h >= 1150) head = [panel({ size: [w, h - 30, 70], at: [0, (h + 30) / 2, -d / 2 + 35] }), ...split(w, Math.round(w / 170), 4).map(([cw, x]) => box(cw, h - base, 70, x, base, -d / 2 + 95, 'main', { round: 30 }))]
  else head = [panel()]

  const rail = fabric
    ? [box(w - 80, 30, d - 80, 0, 0, 0, 'dark'), box(w, base, d, 0, 30, 0, 'main', { round: 50 })]
    : low
      ? [box(w * 0.82, base - 80, d * 0.86, 0, 0, 0, 'dark'), box(w, 80, d, 0, base - 80, 0, 'main', { round: 8 })]
      : [...squareLegs(w, d, base - 20, has('철제') ? 35 : 65, 'main'), box(w, has('철제') ? 40 : 120, d, 0, base - (has('철제') ? 60 : 140), 0, 'main', { round: 10 })]
  return [...rail, ...head, ...bedding]
}

// ── 의자 ──────────────────────────────────────────────
function chair({ w, h, d, has }) {
  const padded = has('가죽', '쿠션', '패브릭', '린넨', '벨벳')
  if (has('스툴')) {
    const t = padded ? 90 : 35
    return [solid('disc', w, t, d, 0, h - t, 0, padded ? 'main' : 'frame', { round: padded ? 35 : 12 }), ...splayLegs(w * 0.95, d * 0.95, h - t, 18, { count: 3, inset: 0.12 })]
  }
  if (has('벤치')) {
    const t = padded ? 90 : 45
    const tone = has('가죽') ? 'metal' : 'frame'
    return [box(w, t, d, 0, h - t, 0, padded ? 'main' : 'frame', { round: padded ? 35 : 8 }), ...squareLegs(w * 0.96, d * 0.92, h - t, tone === 'metal' ? 25 : 55, tone), ...[-1, 1].map((s) => box(w * 0.94, 30, 25, 0, h - t - 30, s * d * 0.42, tone))]
  }

  const seat = clamp(h * 0.54, 360, 460)
  const panelBack = (bh, t = 60, tone = 'main', bw = w * 0.86) => box(bw, bh, t, 0, h - bh, -d / 2 + t / 2, tone, { round: t / 2.4 })

  if (has('오피스', '메쉬')) {
    const metal = has('메쉬') ? 'main' : 'frame'
    return [
      ...range(5).flatMap((i) => { const a = (i * 2 * Math.PI) / 5 + Math.PI / 2; const [x, z] = [Math.cos(a) * w * 0.46, Math.sin(a) * d * 0.46]; return [rod([0, 95, 0], [x, 60, z], 18, metal), rod([x - 12, 25, z], [x + 12, 25, z], 25, 'dark')] }),
      rod([0, 80, 0], [0, seat - 90, 0], 24, 'dark'), box(w * 0.76, 100, d * 0.78, 0, seat - 90, d * 0.06, 'main', { round: 45 }),
      box(w * 0.72, h - seat - 40, 70, 0, seat + 40, -d / 2 + 45, has('메쉬') ? 'mesh' : 'main', { round: 30 }), box(60, 160, 25, 0, seat - 80, -d / 2 + 22, metal),
      ...[-1, 1].flatMap((s) => [box(60, 30, d * 0.5, s * (w / 2 - 30), seat + 190, 0, metal, { round: 12 }), box(30, 250, 45, s * (w / 2 - 30), seat - 50, 0, metal), box(w * 0.14, 25, 45, s * (w / 2 - w * 0.1), seat - 55, 0, metal)]),
    ]
  }
  if (has('슬링')) {
    const x = w / 2 - 25
    return [
      ...[-1, 1].flatMap((s) => [rod([s * x, 20, d / 2 - 25], [s * x, h - 20, -d / 2 + 25], 22), rod([s * (x - 45), 20, -d / 2 + 60], [s * (x - 45), h * 0.5, d / 2 - 30], 22)]),
      rod([-x, h - 25, -d / 2 + 25], [x, h - 25, -d / 2 + 25], 18), rod([-x, h * 0.5, d / 2 - 30], [x, h * 0.5, d / 2 - 30], 18), rod([-x, 60, d / 2 - 60], [x, 60, d / 2 - 60], 14), rod([-x, 60, -d / 2 + 90], [x, 60, -d / 2 + 90], 14),
      box(w * 0.8, h * 0.72, 14, 0, h * 0.27, -d * 0.2, 'main', { tilt: -28 }), box(w * 0.8, 14, d * 0.52, 0, h * 0.38, d * 0.16, 'main', { tilt: -18 }),
    ]
  }
  if (has('튜블러')) {
    const x = w / 2 - 14
    return [box(w - 70, 170, d * 0.82, 0, seat - 170, d * 0.05, 'main', { round: 60 }), box(w - 70, h - seat + 60, 150, 0, seat - 60, -d / 2 + 85, 'main', { round: 60 }),
      ...[-1, 1].flatMap((s) => [rod([s * x, 14, -d / 2 + 30], [s * x, 14, d / 2 - 14], 14, 'chrome'), rod([s * x, 14, d / 2 - 14], [s * x, seat + 130, d / 2 - 14], 14, 'chrome'), rod([s * x, seat + 130, d / 2 - 14], [s * x, seat + 130, -d / 2 + 60], 14, 'chrome')]),
      rod([-x, 14, -d / 2 + 30], [x, 14, -d / 2 + 30], 14, 'chrome')]
  }
  if (has('부클')) {
    return [solid('disc', w * 0.8, 25, d * 0.8, 0, 0, 0, 'dark'), solid('wrap', w, h * 0.72, d * 0.9, 0, 25, -d * 0.05, 'main', { t: w * 0.2, round: 60 }), solid('wrap', w * 0.94, h * 0.5, d * 0.6, 0, h * 0.5, -d * 0.2, 'main', { t: w * 0.2, round: 60 }), solid('disc', w * 0.9, seat - 25, d * 0.94, 0, 25, d * 0.03, 'main', { round: 60 })]
  }
  if (has('라운지')) {
    const shell = has('셸')
    const arms = shell ? splayLegs(w * 0.9, d, seat - 100, 24, { inset: 0.06 }) : [...corners.map(([sx, sz]) => box(60, seat + 130, 60, sx * (w / 2 - 35), 0, sz * (d / 2 - 35), 'frame')), ...[-1, 1].map((s) => box(70, 30, d, s * (w / 2 - 35), seat + 130, 0, 'frame', { round: 8 })), box(w - 80, 80, d - 80, 0, 150, 0, 'frame')]
    return [...arms, ...(shell ? [solid('arch', w, h - seat + 20, 22, 0, seat - 20, -d / 2 + 20, 'frame', { rise: 160 }), box(w * 0.9, 25, d * 0.9, 0, seat - 100, d * 0.02, 'frame', { round: 10 }), box(w * 0.76, 60, d * 0.76, 0, seat - 75, d * 0.05, 'main', { round: 25 }), box(w * 0.66, (h - seat) * 0.66, 50, 0, seat + (h - seat) * 0.15, -d / 2 + 55, 'main', { round: 22 })]
      : [box(w - 150, 180, d * 0.82, 0, 220, d * 0.05, 'main', { round: 55 }), box(w - 150, h - 360, 170, 0, 360, -d / 2 + 95, 'main', { round: 60 })])]
  }
  if (has('캔틸레버')) {
    const x = w / 2 - 12
    return [box(w - 40, 25, d * 0.8, 0, seat - 25, d * 0.04, 'main', { round: 8 }), box(w - 40, h * 0.3, 22, 0, h * 0.68, -d / 2 + 14, 'main', { round: 8 }),
      ...[-1, 1].flatMap((s) => [rod([s * x, 12, -d / 2 + 30], [s * x, 12, d / 2 - 12], 12, 'chrome'), rod([s * x, 12, d / 2 - 12], [s * x, seat - 15, d / 2 - 12], 12, 'chrome'), rod([s * x, seat - 15, d / 2 - 12], [s * x, seat - 15, -d / 2 + 14], 12, 'chrome'), rod([s * x, seat - 15, -d / 2 + 14], [s * x, h, -d / 2 + 14], 12, 'chrome')]),
      rod([-x, 12, -d / 2 + 30], [x, 12, -d / 2 + 30], 12, 'chrome')]
  }

  // 다이닝 체어: 다리·좌판은 같고 등받이만 다르다
  const tone = has('스틸', '성형') || (has('가죽') && !has('월넛', '오크')) ? 'metal' : has('메탈') ? 'main' : 'frame'
  const r = tone === 'frame' ? 18 : 12
  const soft = has('가죽', '패브릭', '린넨', '벨벳', '스틸', '곡목')
  const cushion = soft ? 70 : 30
  const seatTone = soft || has('성형', '메탈') ? 'main' : has('페이퍼코드') ? 'cord' : 'frame'
  const legs = splayLegs(w, d, seat - cushion, r, { tone, inset: 0.06 })
  const sit = box(w * 0.94, cushion, d * 0.88, 0, seat - cushion, d * 0.04, seatTone, { round: soft ? 28 : 10 })
  const [bz, px] = [-d / 2 + 22, w * 0.4]
  const stiles = (t = tone) => [-1, 1].map((s) => rod([s * px, seat - 40, bz], [s * px, h - 10, bz], r, t))
  if (has('폴딩')) return [...[-1, 1].flatMap((s) => [rod([s * (w / 2 - 14), 0, d / 2 - 14], [s * (w / 2 - 14), h, -d / 2 + 14], 14), rod([s * (w / 2 - 45), 0, -d / 2 + 14], [s * (w / 2 - 45), seat, d / 2 - 60], 14)]), ...split(w * 0.8, 6, 10).map(([sw, x]) => box(sw, 18, d * 0.72, x, seat - 18, 0, 'frame')), box(w - 20, 110, 18, 0, h - 120, -d / 2 + 24, 'frame')]
  if (has('셸', '벨벳')) return [...legs, solid('wrap', w, h - seat + 90, d * 0.7, 0, seat - 90, -d * 0.15, 'main', { t: 45, round: 20 }), sit]
  if (has('곡목', '암체어')) return [...legs, sit, ...[-1, 1].map((s) => rod([s * (w / 2 - 20), seat - 60, d * 0.28], [s * (w / 2 - 20), h - 30, d * 0.1], r)), ...stiles(), solid('wrap', w, 35, d * 0.72, 0, h - 35, -d * 0.14, 'frame', { t: 40 })]
  if (has('스핀들')) return [...legs, sit, ...range(7).map((i) => rod([(i - 3) * w * 0.1, seat - 10, bz + 30], [(i - 3) * w * 0.14, h - 20, bz], 8)), solid('wrap', w, 35, 90, 0, h - 35, -d / 2 + 45, 'frame', { t: 25 })]
  if (has('라탄')) return [...legs, sit, ...stiles(), solid('arch', w * 0.86, h - seat - 90, 24, 0, seat + 90, bz, 'frame', { rise: 110 }), box(w * 0.66, h - seat - 190, 30, 0, seat + 130, bz, 'rattan', { round: 12 })]
  return [...legs, sit, ...stiles(), panelBack(has('페이퍼코드') ? 130 : (h - seat) * (has('메탈') ? 0.95 : 0.6), soft ? 60 : 24, seatTone === 'cord' ? 'frame' : seatTone)]
}

// ── 색 ────────────────────────────────────────────────
// 먼저 적은 말이 먼저 걸린다 (예: "화이트 오크"는 화이트가 아니라 나무색)
const woods = [['화이트오크', '#dcc6a0'], ['월넛', '#6d4631'], ['호두', '#6d4631'], ['체리', '#97502f'], ['애쉬', '#d2b68c'], ['오크', '#c79f69'], ['파인', '#d6b47e'], ['라탄', '#b98a52'], ['내추럴', '#cba672']]
const paints = [
  ['딥브라운', '#4b3024'], ['카멜', '#b5814f'], ['모카', '#75543f'], ['브라운', '#7d4b2f'], ['웜그레이', '#9a9086'], ['포그', '#b4b4b0'], ['차콜', '#45423f'], ['스모크', '#6b6259'], ['그레이', '#8b8b8a'],
  ['블랙', '#2b2a29'], ['네이비', '#2a3650'], ['블루', '#7e949f'], ['세이지', '#97a084'], ['딥그린', '#3d4a35'], ['올리브', '#6c6c4b'], ['그린', '#6f8064'], ['피치', '#e3b9a3'], ['버터', '#ecdfb6'],
  ['오트밀', '#cdbca2'], ['샌드', '#cdb898'], ['베이지', '#d3c2a6'], ['린넨', '#d2c4ac'], ['크림', '#e8ddc6'], ['라임스톤', '#ded2bd'], ['테라조', '#e6dfd2'], ['아이보리', '#ebe3d2'], ['화이트', '#f1ede4'],
]
const squash = (s) => String(s ?? '').replace(/\s/g, '')
const find = (list, text) => list.find(([word]) => text.includes(word))?.[1]

/** 부품 재질(tone)별 색. 옵션 이름의 색을 먼저 보고, 없으면 상품 이름에서 찾는다 */
export function furnitureColors({ type, name, label }) {
  const texts = [squash(label), squash(name)]
  const wood = texts.map((t) => find(woods, t)).find(Boolean)
  const paint = texts.map((t) => find(paints, t.replace('화이트오크', ''))).find(Boolean)
  const title = texts[1]
  const has = (...words) => words.some((w) => title.includes(w))
  // 천·가죽을 씌운 가구는 색 이름을, 나무 가구는 나무 이름을 먼저 쓴다
  const covered = type === '소파' || (type === '침대' && has('패브릭', '부클', '토퍼', '린넨')) || (type === '의자' && has('패브릭', '가죽', '부클', '린넨', '벨벳', '코듀로이', '메쉬', '슬링', '셸'))
  const leather = has('가죽') || has('셸라운지') ? '#9a6238' : '#d3c5ab'
  const bare = find(woods, texts[0]) ?? find(paints, texts[0]) ?? wood ?? paint ?? '#c79f69' // 나무 가구: 옵션의 나무 → 옵션의 색 → 상품 이름
  const main = covered ? paint ?? leather : (type === '의자' && has('곡목') ? '#d3c5ab' : bare)
  return {
    // 나무 프레임 소파는 색 이름이 프레임의 색이라 쿠션은 밝은 천으로 둔다
    main: type === '소파' && has('프레임') && !texts[0].includes('베이지') ? '#d9ccb4' : main,
    frame: type === '테이블' || type === '수납장' ? main : wood ?? (type === '의자' && !covered ? main : has('딥브라운', '체스터', '모카') ? '#5f402c' : '#9b6f47'),
    wood: wood ?? '#8f6240',
    metal: has('세라믹') ? '#e4ddcf' : '#2f2e2d', chrome: '#b4b6b8', dark: '#37332f', inside: '#5c4a3a', handle: has('오프화이트', '화이트', '세이지') ? '#8b7a64' : '#3d342c',
    glass: has('스모크') ? '#5d534a' : '#c9d3cf', rattan: '#cfab74', cord: '#dfcfae', mesh: '#b9b8b3', soft: '#f3eee4', blanket: '#ddd0ba',
  }
}

// ── 규격에 맞추기 ─────────────────────────────────────
const rad = (deg) => (deg * Math.PI) / 180

/** 부품 하나가 차지하는 범위 [[최소 x, y, z], [최대 x, y, z]] */
function extent(p) {
  if (p.shape === 'rod') {
    const along = p.to.map((v, i) => v - p.from[i])
    const length = Math.hypot(...along)
    const reach = along.map((v) => Math.sqrt(Math.max(0, 1 - (v / length) ** 2)))
    return [0, 1].map((side) => [0, 1, 2].map((i) => (side ? Math.max(p.from[i] + reach[i] * p.r, p.to[i] + reach[i] * p.r2) : Math.min(p.from[i] - reach[i] * p.r, p.to[i] - reach[i] * p.r2))))
  }
  const [w, h, d] = p.size
  const [c, s] = [Math.abs(Math.cos(rad(p.tilt ?? 0))), Math.abs(Math.sin(rad(p.tilt ?? 0)))]
  const half = [w / 2, (h * c + d * s) / 2, (h * s + d * c) / 2]
  return [p.at.map((v, i) => v - half[i]), p.at.map((v, i) => v + half[i])]
}

export function furnitureBounds(parts) {
  const all = parts.map(extent)
  return [0, 1].map((side) => [0, 1, 2].map((i) => Math[side ? 'max' : 'min'](...all.map((e) => e[side][i]))))
}

// 모양을 만들며 생긴 작은 차이를 없애 전체 크기를 규격과 같게 한다 (벽까지 거리가 눈으로도 맞아야 한다)
function fit(parts, size) {
  const [min, max] = furnitureBounds(parts)
  const scale = size.map((s, i) => s / (max[i] - min[i]))
  const middle = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2]
  const move = (v) => v.map((n, i) => (n - middle[i]) * scale[i])
  return parts.map((p) => (p.shape === 'rod' ? { ...p, from: move(p.from), to: move(p.to) } : { ...p, at: move(p.at), size: p.size.map((n, i) => n * scale[i]) }))
}

const makers = { 소파: sofa, 테이블: table, 수납장: storage, 침대: bed, 의자: chair }

/** 종류별 가구 모양의 부품 목록. 아는 종류가 아니거나 규격이 없으면 null */
export function furnitureShape({ type, name, width, height, depth }) {
  const make = Object.hasOwn(makers, type ?? '') ? makers[type] : null
  if (!make || !(width > 0 && height > 0 && depth > 0)) return null
  const title = squash(name)
  const has = (...words) => words.some((word) => title.includes(word))
  return fit(make({ w: width, h: height, d: depth, has, name: title }), [width, height, depth])
}
