// 사진으로 만든 방(가구 배치 결과, GET /api/placements/{requestKey}/result)을 풀고 3D 면을 만드는 계산.
// 화면과 분리해서 테스트한다. 규칙은 팀 문서 '가구배치_3D_프론트.md' 4·5장을 따른다.
// 좌표는 Three.js 기준(x 오른쪽, y 위, z 카메라 쪽), 결과의 단위는 mm. 원래 카메라는 원점에서 -z 방향을 본다.

export const CUT_RATIO = 1.08 // 이웃 깊이 비가 이보다 크면 다른 물체로 보고 면을 잇지 않는다
export const DEFAULT_VIEW = { maxYawDeg: 15, maxPitchDeg: 8 } // 결과에 view가 없을 때 시점 회전 범위(±도)
const GRID = 2 // 깊이 지도 2픽셀마다 꼭짓점 하나

// ---------- 풀기 ----------

export function base64ToBytes(text) {
  const raw = atob(text)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i)
  return bytes
}

export function bytesToBase64(bytes) {
  let raw = ''
  for (let i = 0; i < bytes.length; i += 0x8000) raw += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(raw)
}

/** uint16-le-mm 깊이 지도 → 픽셀마다 거리(mm). 0은 값 없음 */
export function readDepth({ width, height, data }) {
  const bytes = base64ToBytes(data)
  if (bytes.length < width * height * 2) throw new Error('깊이 지도 크기가 맞지 않아요')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const values = new Uint16Array(width * height)
  for (let i = 0; i < values.length; i += 1) values[i] = view.getUint16(i * 2, true)
  return values
}

export function writeDepth(values) {
  const bytes = new Uint8Array(values.length * 2)
  const view = new DataView(bytes.buffer)
  values.forEach((v, i) => view.setUint16(i * 2, Math.max(0, Math.min(65535, Math.round(v))), true))
  return bytesToBase64(bytes)
}

/** 2bit-right-down 경계 → 픽셀마다 0~3 (1 = 오른쪽 이웃과 끊김, 2 = 아래 이웃과 끊김). 한 바이트에 4픽셀, 낮은 비트부터 */
export function readEdges({ data }, count) {
  const bytes = base64ToBytes(data)
  const cuts = new Uint8Array(count)
  for (let i = 0; i < count; i += 1) cuts[i] = (bytes[i >> 2] >> ((i & 3) * 2)) & 3
  return cuts
}

export function writeEdges(cuts) {
  const bytes = new Uint8Array(Math.ceil(cuts.length / 4))
  cuts.forEach((c, i) => { bytes[i >> 2] |= (c & 3) << ((i & 3) * 2) })
  return bytesToBase64(bytes)
}

const vec = (a) => (Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) ? a.map(Number) : null)
const positive = (n) => (Number(n) > 0 ? Number(n) : null)

/** 서버 결과를 화면에서 쓰는 모양으로 바꾼다. 꼭 필요한 값이 없으면 오류 */
export function parsePlacementResult(raw) {
  const image = { width: positive(raw?.image?.width), height: positive(raw?.image?.height) }
  const depth = raw?.depth
  const floor = raw?.floor && {
    origin: vec(raw.floor.origin), widthAxis: vec(raw.floor.widthAxis), depthAxis: vec(raw.floor.depthAxis), up: vec(raw.floor.up),
  }
  const space = raw?.space && { width: positive(raw.space.widthMm), depth: positive(raw.space.depthMm), height: positive(raw.space.heightMm) }
  const hFov = positive(raw?.camera?.horizontalFovDeg)
  const vFov = positive(raw?.camera?.verticalFovDeg)
  if (!image.width || !image.height || !hFov || !vFov || !depth?.width || !depth?.height || !depth?.data
    || !floor || Object.values(floor).some((v) => !v) || !space || Object.values(space).some((v) => !v)) {
    throw new Error('배치 결과 형식이 맞지 않아요')
  }
  const values = readDepth(depth)
  const count = depth.width * depth.height
  const view = {
    maxYawDeg: positive(raw.view?.maxYawDeg) ?? DEFAULT_VIEW.maxYawDeg,
    maxPitchDeg: positive(raw.view?.maxPitchDeg) ?? DEFAULT_VIEW.maxPitchDeg,
  }
  const restoration = raw.restoration?.restored && raw.restoration.depth?.data && raw.restoration.image
    ? { depth: readDepth(raw.restoration.depth), width: raw.restoration.depth.width, height: raw.restoration.depth.height, imageUrl: raw.restoration.image }
    : null
  const furniture = raw.furniture ?? {}
  return {
    image,
    camera: { horizontalFovDeg: hFov, verticalFovDeg: vFov },
    floor,
    space,
    furniturePosition: vec(furniture.position),
    modelUrl: furniture.modelUrl ?? null,
    depth: { width: depth.width, height: depth.height, values },
    cuts: raw.edges?.data ? readEdges(raw.edges, count) : null,
    view,
    restoration,
  }
}

// ---------- 방 면 만들기 ----------

/** 칸 [x0, x1) × [y0, y1) 안의 픽셀 중 하나라도 끊김이 있는지. 모서리 픽셀만 보면 놓친다 */
export function cellHasCut(cuts, width, x0, x1, y0, y1) {
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) if (cuts[y * width + x]) return true
  }
  return false
}

const tooDeep = (zs) => Math.max(...zs) / Math.min(...zs) > CUT_RATIO

/**
 * 깊이 지도를 3D 면으로 만든다. 꼭짓점은 m 단위(3D 화면은 1 = 1m).
 * mode 'photo': 깊이 0이 있거나 끊김이 있는 칸을 뺀다(cuts가 없으면 깊이 비 1.08로 판단).
 * mode 'restore': 깊이 0(복원 없음)이 있거나 깊이 비가 1.08을 넘는 칸을 뺀다.
 * → { positions, uvs, indices }
 */
export function buildSurface({ values, width, height, horizontalFovDeg, aspect, cuts = null, mode = 'photo' }) {
  const tanH = Math.tan((horizontalFovDeg * Math.PI) / 360)
  const xs = []
  for (let x = 0; x < width - 1; x += GRID) xs.push(x)
  xs.push(width - 1)
  const ys = []
  for (let y = 0; y < height - 1; y += GRID) ys.push(y)
  ys.push(height - 1)

  const positions = new Float32Array(xs.length * ys.length * 3)
  const uvs = new Float32Array(xs.length * ys.length * 2)
  ys.forEach((py, row) => xs.forEach((px, col) => {
    const i = row * xs.length + col
    const z = values[py * width + px] / 1000
    const u = (px + 0.5) / width
    const v = (py + 0.5) / height
    const xn = (u - 0.5) * 2 * tanH
    const yn = (v - 0.5) * 2 * tanH * aspect
    positions.set([xn * z, -yn * z, -z], i * 3)
    uvs.set([u, 1 - v], i * 2)
  }))

  const indices = []
  for (let row = 0; row < ys.length - 1; row += 1) {
    for (let col = 0; col < xs.length - 1; col += 1) {
      const [x0, x1, y0, y1] = [xs[col], xs[col + 1], ys[row], ys[row + 1]]
      const zs = [values[y0 * width + x0], values[y0 * width + x1], values[y1 * width + x0], values[y1 * width + x1]]
      if (zs.some((z) => !z)) continue
      if (mode === 'photo' && (cuts ? cellHasCut(cuts, width, x0, x1, y0, y1) : tooDeep(zs))) continue
      if (mode === 'restore' && tooDeep(zs)) continue
      const a = row * xs.length + col
      const b = a + 1
      const c = a + xs.length
      const d = c + 1
      indices.push(a, c, b, b, c, d)
    }
  }
  return { positions, uvs, indices: Uint32Array.from(indices) }
}

// ---------- 바닥 좌표 ----------

const add = (a, b) => a.map((v, i) => v + b[i])
const scale = (a, s) => a.map((v) => v * s)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const sub = (a, b) => a.map((v, i) => v - b[i])

/**
 * 배치 공간의 바닥 좌표계. 배치 화면의 방 좌표(가운데 (0, 0), x 오른쪽, z 앞쪽, mm)와 결과 좌표를 잇는다.
 * center = 공간 바닥 한가운데(= 시점 회전 중심), matrix = 방 좌표(m) → 3D 화면 좌표(m)의 4×4 행렬(열 순서)
 */
export function spaceFrame({ floor, space }) {
  const { origin, widthAxis, depthAxis, up } = floor
  const center = add(origin, add(scale(widthAxis, space.width / 2), scale(depthAxis, space.depth / 2)))
  const t = scale(center, 1 / 1000)
  const matrix = [...widthAxis, 0, ...up, 0, ...depthAxis, 0, ...t, 1]
  return { center, matrix }
}

/** 결과 좌표의 바닥 위 점(mm) → 방 좌표 { x, z } (mm) */
export function toRoomPoint(point, { floor, space }) {
  const { center } = spaceFrame({ floor, space })
  const d = sub(point, center)
  return { x: Math.round(dot(d, floor.widthAxis)), z: Math.round(dot(d, floor.depthAxis)) }
}

export const clampView = (n, max) => Math.max(-max, Math.min(max, n))

// ---------- 샘플(서버 없이 화면 확인)용 ----------

// 8×8 연립방정식 (가우스 소거). 풀 수 없으면 null
function solve(a, b) {
  const n = b.length
  const m = a.map((row, i) => [...row, b[i]])
  for (let c = 0; c < n; c += 1) {
    let p = c
    for (let r = c + 1; r < n; r += 1) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r
    if (Math.abs(m[p][c]) < 1e-12) return null
    ;[m[c], m[p]] = [m[p], m[c]]
    for (let r = 0; r < n; r += 1) {
      if (r === c) continue
      const f = m[r][c] / m[c][c]
      for (let k = c; k <= n; k += 1) m[r][k] -= f * m[c][k]
    }
  }
  return m.map((row, i) => row[n] / row[i])
}

const norm = (a) => Math.hypot(...a)
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/**
 * 바닥 네 점(사진 비율 좌표, 뒤 왼쪽 → 뒤 오른쪽 → 앞 오른쪽 → 앞 왼쪽)과 공간 가로·깊이로 카메라에 대한 바닥 위치를 구한다.
 * 화각은 모르므로 35~110°에서 직사각형이 가장 잘 맞는 값을 찾는다. 서버 계산을 흉내 낸 샘플용이다.
 * → { horizontalFovDeg, floor: { origin, widthAxis, depthAxis, up, cameraHeightMm } } 또는 null(계산 불가)
 */
export function estimateFloorPose(points, widthMm, depthMm, aspect) {
  const plane = [[0, 0], [widthMm, 0], [widthMm, depthMm], [0, depthMm]]
  let best = null
  for (let fov = 35; fov <= 110; fov += 0.5) {
    const tanH = Math.tan((fov * Math.PI) / 360)
    const img = points.map(({ x, y }) => [(x - 0.5) * 2 * tanH, (y - 0.5) * 2 * tanH * aspect])
    const a = []
    const b = []
    plane.forEach(([u, v], i) => {
      const [x, y] = img[i]
      a.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); b.push(x)
      a.push([0, 0, 0, u, v, 1, -u * y, -v * y]); b.push(y)
    })
    const h = solve(a, b)
    if (!h) continue
    const h1 = [h[0], h[3], h[6]]
    const h2 = [h[1], h[4], h[7]]
    const h3 = [h[2], h[5], 1]
    const ratio = norm(h1) / norm(h2)
    const skew = dot(h1, h2) / (norm(h1) * norm(h2))
    const score = (ratio - 1) ** 2 + skew ** 2
    if (!best || score < best.score) best = { score, fov, h1, h2, h3 }
  }
  if (!best || best.score > 0.01) return null
  const s = 2 / (norm(best.h1) + norm(best.h2))
  const sign = best.h3[2] > 0 ? 1 : -1 // 바닥은 카메라 앞에 있어야 한다
  const toThree = (v) => [v[0] * s * sign, -v[1] * s * sign, -v[2] * s * sign] // 아래쪽 y·앞쪽 z → Three.js
  const widthAxis = toThree(best.h1)
  const depthAxis = toThree(best.h2)
  const origin = toThree(best.h3)
  let up = cross(widthAxis, depthAxis)
  up = scale(up, 1 / norm(up))
  if (dot(up, origin) > 0) up = scale(up, -1) // 위쪽은 바닥에서 카메라 쪽
  const cameraHeightMm = -dot(up, origin)
  if (!(cameraHeightMm > 0)) return null
  return { horizontalFovDeg: best.fov, floor: { origin, widthAxis, depthAxis, up, cameraHeightMm } }
}

/**
 * 바닥과 벽 세 면, 천장으로 된 상자 방의 깊이 지도(샘플 결과용). 공간 양옆으로 벽을 띄워 둔다.
 * → { width, height, values(Uint16Array, mm) }
 */
export function boxRoomDepth({ floor, space, horizontalFovDeg, image, shortSide = 360 }) {
  const ratio = shortSide / Math.min(image.width, image.height)
  const width = Math.round(image.width * ratio)
  const height = Math.round(image.height * ratio)
  const tanH = Math.tan((horizontalFovDeg * Math.PI) / 360)
  const aspect = image.height / image.width
  const { origin, widthAxis, depthAxis, up } = floor
  const side = 800
  const planes = [
    [origin, up], // 바닥
    [origin, depthAxis], // 안쪽 벽
    [sub(origin, scale(widthAxis, side)), widthAxis], // 왼쪽 벽
    [add(origin, scale(widthAxis, space.width + side)), scale(widthAxis, -1)], // 오른쪽 벽
    [add(origin, scale(up, Math.max(space.height, 2400))), scale(up, -1)], // 천장
  ]
  const values = new Uint16Array(width * height)
  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < width; px += 1) {
      const d = [((px + 0.5) / width - 0.5) * 2 * tanH, -((py + 0.5) / height - 0.5) * 2 * tanH * aspect, -1]
      let t = 30000
      for (const [p, n] of planes) {
        const den = dot(n, d)
        if (den >= 0) continue
        const hit = dot(n, p) / den
        if (hit > 0 && hit < t) t = hit
      }
      values[py * width + px] = Math.min(65535, Math.round(t))
    }
  }
  return { width, height, values }
}

/** 깊이 비로 끊김을 찾는다(샘플 결과의 edges용) */
export function depthCuts(values, width, height) {
  const cuts = new Uint8Array(width * height)
  const jump = (a, b) => a && b && Math.max(a, b) / Math.min(a, b) > CUT_RATIO
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x
      if (x + 1 < width && jump(values[i], values[i + 1])) cuts[i] |= 1
      if (y + 1 < height && jump(values[i], values[i + width])) cuts[i] |= 2
    }
  }
  return cuts
}
