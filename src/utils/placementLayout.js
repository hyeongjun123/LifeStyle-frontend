// 3D 가구 배치의 위치 계산 (화면과 분리해서 테스트한다). 길이는 모두 mm.
// 좌표: 방 바닥 한가운데가 (0, 0), x는 오른쪽이 +, z는 보는 사람 쪽이 + (안쪽 벽은 -깊이/2).
// 위치(x, z)는 가구 바닥의 한가운데다.

const EPS = 0.5 // 소수 계산 오차 때문에 딱 맞는 가구가 "넘는다"로 나오지 않게

/** 가구를 돌렸을 때 바닥에서 차지하는 가로·깊이 (벽과 나란한 상자 기준) */
export function footprint({ width, depth }, rotation) {
  const rad = (rotation * Math.PI) / 180
  const cos = Math.abs(Math.cos(rad))
  const sin = Math.abs(Math.sin(rad))
  return { width: width * cos + depth * sin, depth: width * sin + depth * cos }
}

// 한 방향에서 [min, max] 범위를 넘지 않게 맞춘다. 가구가 범위보다 크면 범위 가운데에 둔다
const clampAxis = (value, size, min, max) => {
  const [lo, hi] = [min + size / 2, max - size / 2]
  return lo > hi ? (min + max) / 2 : Math.min(hi, Math.max(lo, value))
}

/** 가구를 옮길 수 있는 바닥 범위 { minX, maxX, minZ, maxZ } (mm). 크기로 만든 방은 방 전체다 */
export const roomArea = (room) => ({ minX: -room.width / 2, maxX: room.width / 2, minZ: -room.depth / 2, maxZ: room.depth / 2 })

/** 범위를 넘지 않는 가장 가까운 위치 */
export function clampToArea({ x, z }, size, rotation, area) {
  const foot = footprint(size, rotation)
  return { x: clampAxis(x, foot.width, area.minX, area.maxX), z: clampAxis(z, foot.depth, area.minZ, area.maxZ) }
}

/** 벽을 넘지 않는 가장 가까운 위치. 옮기거나 돌리거나 옵션을 바꾼 뒤에 쓴다 */
export const clampToRoom = (point, size, rotation, room) => clampToArea(point, size, rotation, roomArea(room))

/** 처음 위치: 안쪽 벽에 붙여 가운데 */
export const startPosition = (size, room) => clampToRoom({ x: 0, z: -room.depth }, size, 0, room)

/** 지금 방향으로 놓았을 때 방을 넘는 방향. 넘지 않으면 빈 배열 */
export function overflowAxes(size, rotation, room) {
  const foot = footprint(size, rotation)
  return [
    foot.width > room.width + EPS && '가로',
    foot.depth > room.depth + EPS && '깊이',
    size.height > room.height + EPS && '높이',
  ].filter(Boolean)
}

/** 가구와 네 벽 사이의 거리(mm, 반올림). 방보다 크면 음수 */
export function wallGaps({ x, z }, size, rotation, room) {
  const foot = footprint(size, rotation)
  const gap = (n) => Math.round(n) + 0 // -0을 0으로
  return {
    left: gap(room.width / 2 + x - foot.width / 2),
    right: gap(room.width / 2 - x - foot.width / 2),
    back: gap(room.depth / 2 + z - foot.depth / 2),
    front: gap(room.depth / 2 - z - foot.depth / 2),
  }
}

/** 사진을 늘리지 않고 면을 채우는 텍스처 크기·위치 (CSS object-fit: cover와 같다) */
export function coverTexture(imageAspect, faceAspect) {
  const x = imageAspect > faceAspect ? faceAspect / imageAspect : 1
  const y = imageAspect > faceAspect ? 1 : imageAspect / faceAspect
  return { repeat: [x, y], offset: [(1 - x) / 2, (1 - y) / 2] }
}

// ── 여러 가구 ──
// 가구 한 개 = { position: { x, z }, size: { width, depth }, rotation } (mm, 도)
// 3D에서는 y축으로 -rotation만큼 돌린다. 그래서 위에서 볼 때 가로 방향은 (cos, sin), 깊이 방향은 (-sin, cos)이다.
function plan({ position, size, rotation }) {
  const rad = (rotation * Math.PI) / 180
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)]
  return { x: position.x, z: position.z, hw: size.width / 2, hd: size.depth / 2, axes: [[cos, sin], [-sin, cos]] }
}

/** 두 가구가 바닥에서 겹치는지 (돌린 사각형끼리 분리축으로 판단). 맞닿기만 하면 겹치지 않는다 */
export function overlaps(a, b) {
  const [p, q] = [plan(a), plan(b)]
  const [dx, dz] = [q.x - p.x, q.z - p.z]
  const reach = (r, [lx, lz]) => r.hw * Math.abs(r.axes[0][0] * lx + r.axes[0][1] * lz) + r.hd * Math.abs(r.axes[1][0] * lx + r.axes[1][1] * lz)
  return [...p.axes, ...q.axes].every((axis) => Math.abs(dx * axis[0] + dz * axis[1]) < reach(p, axis) + reach(q, axis) - EPS)
}

/** 겹치는 가구 쌍의 순서 [[0, 2], …] */
export function overlappingPairs(items) {
  const pairs = []
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) if (overlaps(items[i], items[j])) pairs.push([i, j])
  return pairs
}

const FREE_STEP = 100

/** 새 가구를 놓을 빈자리: 안쪽 벽부터 앞으로, 가운데부터 양옆으로 찾는다. 빈자리가 없으면 방 가운데 */
export function freeSpot(size, room, others) {
  const foot = footprint(size, 0)
  const [limitX, limitZ] = [(room.width - foot.width) / 2, (room.depth - foot.depth) / 2]
  if (limitX < 0 || limitZ < 0) return { x: 0, z: 0 }
  for (let z = -limitZ; z <= limitZ + EPS; z += FREE_STEP) {
    for (let step = 0; step * FREE_STEP <= limitX + EPS; step++) {
      for (const x of step ? [step * FREE_STEP, -step * FREE_STEP] : [0]) {
        const spot = clampToRoom({ x, z }, size, 0, room)
        if (!others.some((o) => overlaps({ position: spot, size, rotation: 0 }, o))) return spot
      }
    }
  }
  return { x: 0, z: 0 }
}

/**
 * 사진으로 만든 방에서 새 가구를 놓을 빈자리: 범위(area) 안에서 기준점(from, 보통 처음 가구)에 가까운 곳부터 찾는다.
 * 앞뒤로 멀어지는 것보다 옆으로 나란히 놓이는 쪽을 먼저 고른다. 빈자리가 없으면 기준점
 */
export function nearestFreeSpot(size, area, others, from = { x: 0, z: 0 }) {
  const foot = footprint(size, 0)
  const [x0, x1, z0, z1] = [area.minX + foot.width / 2, area.maxX - foot.width / 2, area.minZ + foot.depth / 2, area.maxZ - foot.depth / 2]
  if (x0 > x1 || z0 > z1) return clampToArea(from, size, 0, area)
  const spots = []
  for (let z = z0; z <= z1 + EPS; z += FREE_STEP) for (let x = x0; x <= x1 + EPS; x += FREE_STEP) spots.push({ x, z })
  const cost = ({ x, z }) => (x - from.x) ** 2 + (2 * (z - from.z)) ** 2
  spots.sort((a, b) => cost(a) - cost(b))
  const free = spots.find((spot) => !others.some((o) => overlaps({ position: spot, size, rotation: 0 }, o)))
  return free ? { x: Math.round(free.x), z: Math.round(free.z) } : clampToArea(from, size, 0, area)
}

/** 옵션에 가로·깊이·높이 규격이 모두 있는지 */
export const hasSize = (option) => Boolean(option?.widthMm && option.depthMm && option.heightMm)

/** 방에 더 놓을 때 쓸 옵션: 규격이 있는 판매 중 옵션 먼저, 없으면 규격이 있는 품절 옵션, 둘 다 없으면 null */
export const placeableOption = (product) => product.options.find((o) => hasSize(o) && !o.soldOut) ?? product.options.find(hasSize) ?? null

/**
 * 3D 방에 놓은 가구들의 처음 상태 (배치 화면이 들고 있어서, 방 크기를 고쳐 다시 비교해도 남는다).
 * { main: { moved, rotation }, extras: [{ key, product, optionId, start, moved, rotation }], selectedKey }
 * moved가 null이면 처음 자리: 이 화면의 가구는 안쪽 벽 가운데, 더 놓은 가구는 놓을 때 찾은 빈자리(start)
 */
export const emptyLayout = { main: { moved: null, rotation: 0 }, extras: [], selectedKey: 'main' }
