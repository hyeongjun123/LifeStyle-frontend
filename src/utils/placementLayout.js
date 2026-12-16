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

// 한 방향에서 벽을 넘지 않게 맞춘다. 가구가 방보다 크면 가운데에 둔다
const clampAxis = (value, size, room) => {
  const limit = (room - size) / 2
  return limit <= 0 ? 0 : Math.min(limit, Math.max(-limit, value))
}

/** 벽을 넘지 않는 가장 가까운 위치. 옮기거나 돌리거나 옵션을 바꾼 뒤에 쓴다 */
export function clampToRoom({ x, z }, size, rotation, room) {
  const foot = footprint(size, rotation)
  return { x: clampAxis(x, foot.width, room.width), z: clampAxis(z, foot.depth, room.depth) }
}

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
