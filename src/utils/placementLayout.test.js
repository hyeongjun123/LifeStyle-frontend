import { expect, it } from 'vitest'
import {
  clampToArea, clampToRoom, coverTexture, footprint, freeSpot, nearestFreeSpot, overflowAxes, overlappingPairs, overlaps, roomArea, startPosition, wallGaps,
} from './placementLayout.js'

const room = { width: 3000, depth: 4000, height: 2400 }
const sofa = { width: 2000, depth: 900, height: 800 }

it('돌리면 바닥에서 차지하는 크기가 바뀐다', () => {
  expect(footprint(sofa, 0)).toEqual({ width: 2000, depth: 900 })
  const turned = footprint(sofa, 90)
  expect(turned.width).toBeCloseTo(900)
  expect(turned.depth).toBeCloseTo(2000)
  expect(footprint(sofa, 45).width).toBeCloseTo(2900 / Math.SQRT2)
})

it('처음에는 안쪽 벽에 붙여 가운데에 둔다', () => {
  const start = startPosition(sofa, room)
  expect(start).toEqual({ x: 0, z: -1550 })
  expect(wallGaps(start, sofa, 0, room)).toEqual({ left: 500, right: 500, back: 0, front: 3100 })
})

it('벽을 넘게 끌어도 벽에서 멈추고, 돌리면 돌린 크기로 다시 맞춘다', () => {
  expect(clampToRoom({ x: 9999, z: 9999 }, sofa, 0, room)).toEqual({ x: 500, z: 1550 })
  const turned = clampToRoom({ x: 500, z: 1550 }, sofa, 90, room)
  expect(turned.x).toBeCloseTo(500)
  expect(turned.z).toBeCloseTo(1000)
})

it('방보다 큰 방향을 알려 주고, 그 방향은 가운데에 둔다', () => {
  const small = { width: 1500, depth: 2500, height: 700 }
  expect(overflowAxes(sofa, 0, small)).toEqual(['가로', '높이'])
  expect(overflowAxes(sofa, 90, small)).toEqual(['높이'])
  expect(clampToRoom({ x: 300, z: 0 }, sofa, 0, small).x).toBe(0)
})

it('크기가 딱 맞으면 넘는 것으로 보지 않는다', () => {
  expect(overflowAxes(sofa, 90, { width: 900, depth: 2000, height: 800 })).toEqual([])
})

it('사진은 비율을 지키고 넘치는 쪽만 자른다', () => {
  expect(coverTexture(1, 2)).toEqual({ repeat: [1, 0.5], offset: [0, 0.25] })
  expect(coverTexture(2, 1)).toEqual({ repeat: [0.5, 1], offset: [0.25, 0] })
})

const table = { width: 1000, depth: 600, height: 450 }
const at = (x, z, size = table, rotation = 0) => ({ position: { x, z }, size, rotation })

it('가구끼리 겹치는지 알려 주고, 맞닿기만 하면 겹치지 않는다', () => {
  expect(overlaps(at(0, 0), at(900, 0))).toBe(true)
  expect(overlaps(at(0, 0), at(1000, 0))).toBe(false)
  expect(overlaps(at(0, 0), at(0, 600))).toBe(false)
})

it('돌린 가구는 돌린 모양으로 겹침을 판단한다', () => {
  // 세운 막대 두 개: 그대로면 떨어져 있고, 하나를 90도 돌리면 가로질러 겹친다
  const bar = { width: 2000, depth: 100, height: 100 }
  expect(overlaps(at(0, 0, bar), at(0, 600, bar))).toBe(false)
  expect(overlaps(at(0, 0, bar), at(0, 600, bar, 90))).toBe(true)
  // 45도로 돌린 정사각형은 모서리끼리 가까워도 사각형 상자 기준보다 덜 겹친다
  const square = { width: 1000, depth: 1000, height: 100 }
  expect(overlaps(at(0, 0, square, 45), at(1150, 1150, square, 45))).toBe(false)
  expect(overlaps(at(0, 0, square, 45), at(1150, 0, square, 45))).toBe(true)
})

it('겹치는 가구 쌍만 골라낸다', () => {
  expect(overlappingPairs([at(0, 0), at(500, 0), at(3000, 0)])).toEqual([[0, 1]])
})

it('새 가구는 다른 가구와 겹치지 않는 안쪽 빈자리에 둔다', () => {
  const sofaAt = at(0, -1550, sofa)
  const spot = freeSpot(table, room, [sofaAt])
  expect(overlaps({ position: spot, size: table, rotation: 0 }, sofaAt)).toBe(false)
  expect(Math.abs(spot.x) + 300 <= room.width / 2).toBe(true)
  expect(freeSpot(table, room, [])).toEqual({ x: 0, z: -1700 })
  // 방보다 크면 가운데
  expect(freeSpot({ width: 5000, depth: 600 }, room, [])).toEqual({ x: 0, z: 0 })
})

// ── 사진 방: 표시한 공간보다 넓은 바닥 범위 ──
it('범위가 가운데에 있지 않아도 가구를 범위 안으로 맞춘다', () => {
  const area = { minX: -3000, maxX: 1000, minZ: -2000, maxZ: 4000 }
  expect(clampToArea({ x: -5000, z: 9000 }, sofa, 0, area)).toEqual({ x: -2000, z: 3550 })
  expect(clampToArea({ x: 0, z: 0 }, sofa, 0, area)).toEqual({ x: 0, z: 0 })
  expect(clampToRoom({ x: 5000, z: 0 }, sofa, 0, room)).toEqual(clampToArea({ x: 5000, z: 0 }, sofa, 0, roomArea(room)))
})

it('사진 방에 더 놓는 가구는 표시한 공간이 좁아도 첫 가구 옆 빈자리에 놓인다', () => {
  // 표시한 공간은 600×600이지만 바닥은 넓게 보이는 경우
  const area = { minX: -3000, maxX: 3000, minZ: -1500, maxZ: 3000 }
  const first = { position: { x: 0, z: 0 }, size: sofa, rotation: 0 }
  const chair = { width: 600, depth: 600, height: 800 }
  const spot = nearestFreeSpot(chair, area, [first], first.position)
  expect(overlaps({ position: spot, size: chair, rotation: 0 }, first)).toBe(false)
  expect(Math.abs(spot.z)).toBeLessThan(400) // 앞뒤보다 옆으로 나란히
  expect(Math.abs(spot.x)).toBeGreaterThanOrEqual(1300) // 소파(가로 2000)의 끝 + 의자 반
  // 세 번째 가구도 앞 두 가구와 겹치지 않는다
  const second = { position: spot, size: chair, rotation: 0 }
  const third = nearestFreeSpot(chair, area, [first, second], first.position)
  expect([first, second].some((o) => overlaps({ position: third, size: chair, rotation: 0 }, o))).toBe(false)
})

it('빈자리가 없으면 기준점(범위 안으로 맞춘 자리)에 놓는다', () => {
  const area = { minX: -1000, maxX: 1000, minZ: -500, maxZ: 500 }
  const first = { position: { x: 0, z: 0 }, size: sofa, rotation: 0 }
  expect(nearestFreeSpot(sofa, area, [first], { x: 0, z: 0 })).toEqual({ x: 0, z: 0 })
})
