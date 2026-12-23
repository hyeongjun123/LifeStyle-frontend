import { describe, expect, it } from 'vitest'
import {
  boxRoomDepth, buildSurface, estimateFloorPose, parsePlacementResult, projectToPhoto,
  readDepth, spaceFrame, toRoomPoint, visibleFloorArea, writeDepth,
} from './placementPhoto.js'

// 카메라 1300mm 높이, 정면을 보는 카메라 앞 바닥 2500×1000mm (뒤 4000mm, 앞 3000mm)
const corners = [[-1250, -1300, -4000], [1250, -1300, -4000], [1250, -1300, -3000], [-1250, -1300, -3000]]
const image = { width: 4000, height: 3000 }
const project = ([x, y, z], fov) => {
  const tanH = Math.tan((fov * Math.PI) / 360)
  return { x: x / -z / (2 * tanH) + 0.5, y: -y / -z / (2 * tanH * 0.75) + 0.5 }
}

describe('깊이 지도 풀기', () => {
  it('uint16 little-endian 깊이를 그대로 되돌린다', () => {
    const values = [0, 1, 1000, 65535]
    expect([...readDepth({ width: 2, height: 2, data: writeDepth(values) })]).toEqual(values)
  })
})

describe('방 면 만들기', () => {
  const flat = (w, h, z) => new Uint16Array(w * h).fill(z)

  it('평평한 벽은 칸을 모두 잇고, 꼭짓점은 깊이만큼 카메라 앞(-z)에 놓인다', () => {
    const s = buildSurface({ values: flat(5, 5, 2000), width: 5, height: 5, horizontalFovDeg: 90, aspect: 1 })
    expect(s.indices.length).toBe(2 * 2 * 6) // 꼭짓점 3×3 → 칸 2×2
    expect(s.positions[2]).toBeCloseTo(-2)
  })

  it('깊이 비가 1.08을 넘는 칸은 뺀다', () => {
    const values = flat(5, 5, 2000)
    for (let y = 0; y < 5; y += 1) values[y * 5 + 4] = 3000 // 오른쪽 끝 줄만 멀다
    const s = buildSurface({ values, width: 5, height: 5, horizontalFovDeg: 90, aspect: 1 })
    expect(s.indices.length).toBe(2 * 6) // 오른쪽 칸 2개가 빠진다
  })

  it('깊이 0(값 없음)이 있는 칸은 뺀다', () => {
    const values = flat(5, 5, 2000)
    values[0] = 0
    const s = buildSurface({ values, width: 5, height: 5, horizontalFovDeg: 90, aspect: 1 })
    expect(s.indices.length).toBe(3 * 6)
  })

  it('대체 메시 꼭짓점을 다시 사진에 비추면 만들 때의 사진 좌표(UV)와 같다', () => {
    const values = flat(5, 5, 2000)
    values[12] = 2600
    const s = buildSurface({ values, width: 5, height: 5, horizontalFovDeg: 70, aspect: 0.75 })
    const uv = projectToPhoto(s.positions, { horizontalFovDeg: 70, aspect: 0.75 })
    uv.forEach((v, i) => expect(v).toBeCloseTo(s.uvs[i], 5))
  })
})

describe('방 메시 GLB 사진 좌표', () => {
  it('카메라 정면 점은 사진 가운데, 오른쪽 위 점은 u·v가 커진다(v는 위쪽이 1)', () => {
    const tan45 = 1 // 화각 90°
    const uv = projectToPhoto(new Float32Array([0, 0, -2, 2 * tan45, 1.5 * tan45, -2]), { horizontalFovDeg: 90, aspect: 0.75 })
    expect([...uv.slice(0, 2)]).toEqual([0.5, 0.5])
    expect(uv[2]).toBeCloseTo(1) // 화면 오른쪽 끝
    expect(uv[3]).toBeCloseTo(1) // 화면 위쪽 끝
  })

  it('카메라 뒤에 있는 점은 사진 밖(0, 0)', () => {
    expect([...projectToPhoto(new Float32Array([1, 1, 0.5]), { horizontalFovDeg: 60, aspect: 1 })]).toEqual([0, 0])
  })
})

describe('바닥 좌표', () => {
  const floor = { origin: [-1250, -1300, -4000], widthAxis: [1, 0, 0], depthAxis: [0, 0, 1], up: [0, 1, 0] }
  const space = { width: 2500, depth: 1000, height: 2400 }

  it('공간 바닥 한가운데가 방 좌표 (0, 0)이고 x는 가로, z는 앞쪽이다', () => {
    expect(toRoomPoint([0, -1300, -3500], { floor, space })).toEqual({ x: 0, z: 0 })
    expect(toRoomPoint([500, -1300, -3200], { floor, space })).toEqual({ x: 500, z: 300 })
    expect(spaceFrame({ floor, space }).matrix.slice(12)).toEqual([0, -1.3, -3.5, 1])
  })

  it('네 점과 공간 크기로 화각과 바닥 위치를 되찾는다 (샘플용)', () => {
    const points = corners.map((c) => project(c, 60))
    const pose = estimateFloorPose(points, 2500, 1000, 0.75)
    expect(pose.horizontalFovDeg).toBeCloseTo(60, 0)
    expect(pose.floor.cameraHeightMm).toBeCloseTo(1300, -1)
    pose.floor.origin.forEach((v, i) => expect(v).toBeCloseTo(corners[0][i], -1))
    expect(pose.floor.up[1]).toBeCloseTo(1, 3)
    expect(pose.floor.depthAxis[2]).toBeCloseTo(1, 3)
  })

  it('직사각형이 될 수 없는 네 점이면 계산하지 않는다', () => {
    const points = [{ x: 0.1, y: 0.2 }, { x: 0.2, y: 0.9 }, { x: 0.9, y: 0.3 }, { x: 0.5, y: 0.5 }]
    expect(estimateFloorPose(points, 2500, 1000, 0.75)).toBeNull()
  })

  it('상자 방 깊이 지도는 사진 가운데 아래(바닥)가 위(벽)보다 가깝다', () => {
    const { width, height, values } = boxRoomDepth({ floor, space, horizontalFovDeg: 60, image, shortSide: 60 })
    expect([width, height]).toEqual([80, 60])
    const at = (u, v) => values[Math.floor(v * height) * width + Math.floor(u * width)]
    expect(at(0.5, 0.95)).toBeLessThan(at(0.5, 0.4))
  })
})

describe('결과 읽기', () => {
  const raw = {
    image, camera: { horizontalFovDeg: 60, verticalFovDeg: 46.8 },
    floor: { origin: [0, -1300, -4000], widthAxis: [1, 0, 0], depthAxis: [0, 0, 1], up: [0, 1, 0], cameraHeightMm: 1300 },
    space: { widthMm: 2500, depthMm: 1000, heightMm: 2400 },
    furniture: { optionId: 1, position: [1250, -1300, -3500], modelUrl: null },
    depth: { width: 2, height: 2, encoding: 'uint16-le-mm', data: writeDepth([1, 2, 3, 4]) },
    view: { maxYawDeg: 15, maxPitchDeg: 8 },
    roomUrl: '/api/placements/k1/room',
  }

  it('view·roomUrl을 그대로 쓰고, 깊이 지도를 풀어 둔다', () => {
    const r = parsePlacementResult(raw)
    expect(r.view).toEqual({ maxYawDeg: 15, maxPitchDeg: 8 })
    expect(r.roomUrl).toBe('/api/placements/k1/room')
    expect(r.space).toEqual({ width: 2500, depth: 1000, height: 2400 })
    expect([...r.depth.values]).toEqual([1, 2, 3, 4])
  })

  it('view가 없으면 좌우 15°, 위아래 8°를 쓰고, roomUrl이 없으면 null(대체 메시)', () => {
    const r = parsePlacementResult({ ...raw, view: undefined, roomUrl: null })
    expect(r.view).toEqual({ maxYawDeg: 15, maxPitchDeg: 8 })
    expect(r.roomUrl).toBeNull()
  })

  it('꼭 필요한 값이 빠지면 오류', () => {
    expect(() => parsePlacementResult({ ...raw, floor: null })).toThrow()
  })
})

describe('사진에 보이는 바닥 범위', () => {
  // 카메라 높이 1300mm, 바닥은 y = -1300 평면, 6000mm 앞에 벽. 표시한 공간은 카메라 앞 3500mm 가운데 2500×1000
  const floor = { origin: [-1250, -1300, -4000], widthAxis: [1, 0, 0], depthAxis: [0, 0, 1], up: [0, 1, 0] }
  const space = { width: 2500, depth: 1000, height: 2400 }
  const camera = { horizontalFovDeg: 90 }
  const image = { width: 800, height: 600 }
  const [w, h] = [80, 60]
  const values = new Uint16Array(w * h)
  for (let py = 0; py < h; py += 1) {
    for (let px = 0; px < w; px += 1) {
      const yn = ((py + 0.5) / h - 0.5) * 2 * 0.75 // tanH = 1, 세로/가로 = 0.75
      const floorDepth = yn > 0 ? 1300 / yn : Infinity
      values[py * w + px] = Math.min(floorDepth, 6000) // 바닥이 벽보다 멀면 벽
    }
  }
  const area = visibleFloorArea({ depth: { width: w, height: h, values }, floor, space, camera, image })

  it('표시한 공간보다 넓은 바닥까지 범위에 넣고, 공간은 꼭 포함한다', () => {
    expect(area.minX).toBeLessThan(-1250)
    expect(area.maxX).toBeGreaterThan(1250)
    expect(area.maxZ).toBeGreaterThan(500)
  })

  it('벽 쪽 점은 빼서, 안쪽으로는 벽(카메라 앞 6000mm = 방 좌표 z -2500)까지만 간다', () => {
    expect(area.minZ).toBeGreaterThan(-2700)
    expect(area.minZ).toBeLessThan(-2000)
  })

  it('바닥 점이 거의 없으면 표시한 공간만', () => {
    const wall = new Uint16Array(w * h).fill(6000)
    expect(visibleFloorArea({ depth: { width: w, height: h, values: wall }, floor, space, camera, image }))
      .toEqual({ minX: -1250, maxX: 1250, minZ: -500, maxZ: 500 })
  })
})
