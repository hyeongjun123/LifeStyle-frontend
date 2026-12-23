// '사진으로 방 만들기'를 보내기 전에, 바닥 네 점과 입력한 가로·깊이가 서로 맞는지 미리 본다.
// 서버(FloorCalibrator)와 같은 계산과 기준이라, 서버가 거절할 이유와 맞는 크기를 보내기 전에 알려 줄 수 있다.
// 다만 서버는 사진에 적힌 화각(EXIF)을 먼저 써 보고 더 너그럽게 통과시킬 때가 있어서, 안내만 하고 보내기를 막지는 않는다.
// 점 순서: 뒤 왼쪽 → 뒤 오른쪽 → 앞 오른쪽 → 앞 왼쪽 (사진 크기 대비 0~1). aspect = 사진 세로/가로
const FOV = { min: 35, max: 110, step: 0.5 }
const MAX_SCALE_RATIO = 1.25
const MAX_SKEW = 0.15
const CAMERA_HEIGHT = { min: 300, max: 2500 } // mm
const HELD_HEIGHT = 1450 // 서서 휴대전화를 든 높이(mm). 크기를 어림할 때만 쓴다
const LONG_SIDE_TAN = Math.tan((69 * Math.PI) / 360) // 휴대전화 기본 카메라: 사진 긴 쪽 화각 약 69°
const SIZE_LIMIT = { min: 300, max: 20000 } // 권할 만한 크기(mm)

// 8개 식을 가우스 소거로 푼다. 풀 수 없으면 null
function solve(rows) {
  const n = rows.length
  const a = rows.map((r) => [...r])
  for (let c = 0; c < n; c += 1) {
    let p = c
    for (let r = c + 1; r < n; r += 1) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    if (Math.abs(a[p][c]) < 1e-12) return null
    ;[a[c], a[p]] = [a[p], a[c]]
    for (let r = c + 1; r < n; r += 1) {
      const f = a[r][c] / a[c][c]
      for (let k = c; k <= n; k += 1) a[r][k] -= f * a[c][k]
    }
  }
  const x = new Array(n)
  for (let r = n - 1; r >= 0; r -= 1) {
    let sum = a[r][n]
    for (let c = r + 1; c < n; c += 1) sum -= a[r][c] * x[c]
    x[r] = sum / a[r][r]
  }
  return x
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n) }

// 이 화각에서 본 바닥 { height(카메라 높이 mm), ratio(가로 배율 ÷ 깊이 배율), skew(직각에서 벗어난 정도) }
function pose(points, width, depth, aspect, tanHalf) {
  const [w, d] = [width / 1000, depth / 1000]
  const world = [[0, 0], [w, 0], [w, d], [0, d]]
  const h = solve(world.flatMap(([X, Y], i) => {
    const x = (points[i].x - 0.5) * 2 * tanHalf
    const y = (points[i].y - 0.5) * 2 * tanHalf * aspect
    return [[X, Y, 1, 0, 0, 0, -x * X, -x * Y, x], [0, 0, 0, X, Y, 1, -y * X, -y * Y, y]]
  }))
  if (!h) return null
  const [h1, h2, h3] = [[h[0], h[3], h[6]], [h[1], h[4], h[7]], [h[2], h[5], 1]]
  const [n1, n2] = [Math.hypot(...h1), Math.hypot(...h2)]
  const r1 = unit(h1)
  const along = dot(r1, h2)
  const r3 = cross(r1, unit(h2.map((v, i) => v - r1[i] * along)))
  return { height: (dot(h3, r3) * 2000) / (n1 + n2), ratio: n1 / n2, skew: Math.abs(dot(h1, h2)) / (n1 * n2) }
}

const tanOf = (fov) => Math.tan((fov * Math.PI) / 360)

/** 서버가 거절할 이유. 'order'(점 순서) | 'size'(가로·깊이 비율) | 'height'(전체 크기) | 'shape'(직사각형이 아님), 통과하면 null */
export function floorProblem(points, { width, depth }, aspect) {
  let best = null
  for (let fov = FOV.min; fov <= FOV.max; fov += FOV.step) {
    const p = pose(points, width, depth, aspect, tanOf(fov))
    if (!p || !(p.height > 0)) continue
    const error = Math.abs(Math.log(p.ratio))
    if (!best || error < best.error) best = { ...p, fov, error }
  }
  if (!best) return 'order'
  if (best.fov <= FOV.min || best.fov >= FOV.max) return 'size'
  if (best.height < CAMERA_HEIGHT.min || best.height > CAMERA_HEIGHT.max) return 'height'
  if (best.ratio > MAX_SCALE_RATIO || best.ratio < 1 / MAX_SCALE_RATIO) return 'size'
  return best.skew > MAX_SKEW ? 'shape' : null
}

const round = (n) => Math.round(n / 50) * 50
const inLimit = (n) => n >= SIZE_LIMIT.min && n <= SIZE_LIMIT.max

/**
 * 네 점에 맞는 크기를 어림한다 { width, depth } (mm). 휴대전화 기본 카메라로 찍었다고 보고 가로·깊이 비율을 구한다.
 * width를 주면 그 가로에 맞는 깊이를, 없으면 서서 찍었다고 보고 가로까지 어림한다. 맞는 크기가 없으면 null
 */
export function suggestSize(points, aspect, width = null) {
  const tanHalf = aspect <= 1 ? LONG_SIDE_TAN : LONG_SIDE_TAN / aspect
  const p = pose(points, 1000, 1000, aspect, tanHalf)
  if (!p || !(p.height > 0)) return null
  const perWidth = 1 / p.ratio // 깊이 ÷ 가로
  const fit = (w) => {
    const size = { width: round(w), depth: round(w * perWidth) }
    return inLimit(size.width) && inLimit(size.depth) && !floorProblem(points, size, aspect) ? size : null
  }
  if (width) {
    const depth = round(width * perWidth)
    if (inLimit(depth) && !floorProblem(points, { width, depth }, aspect)) return { width, depth }
  }
  const height = pose(points, 1000, 1000 * perWidth, aspect, tanHalf)?.height
  return height > 0 ? fit((1000 * HELD_HEIGHT) / height) : null
}
