import { describe, expect, it } from 'vitest'
import {
  boxRoomDepth, buildSurface, cellHasCut, depthCuts, estimateFloorPose, parsePlacementResult,
  readDepth, readEdges, spaceFrame, toRoomPoint, writeDepth, writeEdges,
} from './placementPhoto.js'

// 카메라 1300mm 높이, 정면을 보는 카메라 앞 바닥 2500×1000mm (뒤 4000mm, 앞 3000mm)
const corners = [[-1250, -1300, -4000], [1250, -1300, -4000], [1250, -1300, -3000], [-1250, -1300, -3000]]
const image = { width: 4000, height: 3000 }
const project = ([x, y, z], fov) => {
  const tanH = Math.tan((fov * Math.PI) / 360)
  return { x: x / -z / (2 * tanH) + 0.5, y: -y / -z / (2 * tanH * 0.75) + 0.5 }
}

describe('깊이 지도와 경계 풀기', () => {
  it('uint16 little-endian 깊이를 그대로 되돌린다', () => {
    const values = [0, 1, 1000, 65535]
    expect([...readDepth({ width: 2, height: 2, data: writeDepth(values) })]).toEqual(values)
  })

  it('2비트 경계를 한 바이트에 4픽셀씩 낮은 비트부터 읽는다', () => {
    const cuts = [1, 2, 3, 0, 0, 1]
    expect([...readEdges({ data: writeEdges(cuts) }, cuts.length)]).toEqual(cuts)
    // 0b00_11_10_01 = 첫 픽셀 1, 둘째 2, 셋째 3, 넷째 0
    expect(writeEdges([1, 2, 3, 0])).toBe(btoa(String.fromCharCode(0b00111001)))
  })

  it('칸 안 어디에 끊김이 있어도 찾는다 (모서리 픽셀만 보지 않는다)', () => {
    const cuts = new Uint8Array(16)
    cuts[1 * 4 + 1] = 2 // 2×2 칸의 안쪽 픽셀
    expect(cellHasCut(cuts, 4, 0, 2, 0, 2)).toBe(true)
    expect(cellHasCut(cuts, 4, 2, 4, 0, 2)).toBe(false)
  })
})

describe('방 면 만들기', () => {
  const flat = (w, h, z) => new Uint16Array(w * h).fill(z)

  it('평평한 벽은 칸을 모두 잇고, 꼭짓점은 깊이만큼 카메라 앞(-z)에 놓인다', () => {
    const s = buildSurface({ values: flat(5, 5, 2000), width: 5, height: 5, horizontalFovDeg: 90, aspect: 1 })
    expect(s.indices.length).toBe(2 * 2 * 6) // 꼭짓점 3×3 → 칸 2×2
    expect(s.positions[2]).toBeCloseTo(-2)
  })

  it('깊이가 끊기는 칸은 빼고, 경계(cuts)가 있으면 경계를 따른다', () => {
    const values = flat(5, 5, 2000)
    for (let y = 0; y < 5; y += 1) values[y * 5 + 4] = 3000 // 오른쪽 끝 줄만 멀다
    const byRatio = buildSurface({ values, width: 5, height: 5, horizontalFovDeg: 90, aspect: 1 })
    expect(byRatio.indices.length).toBe(2 * 6) // 오른쪽 칸 2개가 빠진다
    const cuts = new Uint8Array(25)
    const byEdges = buildSurface({ values, width: 5, height: 5, horizontalFovDeg: 90, aspect: 1, cuts })
    expect(byEdges.indices.length).toBe(4 * 6) // 서버가 끊김이 없다고 하면 잇는다
  })

  it('복원 깊이는 0(복원 없음)이 있는 칸과 깊이 비 1.08을 넘는 칸을 뺀다', () => {
    const values = flat(5, 5, 2000)
    values[0] = 0
    values[24] = 2500
    const s = buildSurface({ values, width: 5, height: 5, horizontalFovDeg: 90, aspect: 1, mode: 'restore' })
    expect(s.indices.length).toBe(2 * 6)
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
    expect(depthCuts(values, width, height).some(Boolean)).toBe(false) // 방 면끼리는 이어져 있다
  })
})

describe('결과 읽기', () => {
  const raw = {
    image, camera: { horizontalFovDeg: 60, verticalFovDeg: 46.8 },
    floor: { origin: [0, -1300, -4000], widthAxis: [1, 0, 0], depthAxis: [0, 0, 1], up: [0, 1, 0], cameraHeightMm: 1300 },
    space: { widthMm: 2500, depthMm: 1000, heightMm: 2400 },
    furniture: { optionId: 1, position: [1250, -1300, -3500], modelUrl: null },
    depth: { width: 2, height: 2, encoding: 'uint16-le-mm', data: writeDepth([1, 2, 3, 4]) },
    edges: null,
  }

  it('view가 없으면 좌우 15°, 위아래 8°를 쓰고, 경계가 없으면 cuts는 null', () => {
    const r = parsePlacementResult(raw)
    expect(r.view).toEqual({ maxYawDeg: 15, maxPitchDeg: 8 })
    expect(r.cuts).toBeNull()
    expect(r.restoration).toBeNull()
    expect(r.space).toEqual({ width: 2500, depth: 1000, height: 2400 })
    expect([...r.depth.values]).toEqual([1, 2, 3, 4])
  })

  it('복원 이미지가 없으면 복원은 쓰지 않는다', () => {
    const r = parsePlacementResult({ ...raw, restoration: { restored: true, depth: raw.depth, image: null } })
    expect(r.restoration).toBeNull()
  })

  it('꼭 필요한 값이 빠지면 오류', () => {
    expect(() => parsePlacementResult({ ...raw, floor: null })).toThrow()
  })
})
