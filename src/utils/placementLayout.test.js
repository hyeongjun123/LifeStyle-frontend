import { expect, it } from 'vitest'
import { clampToRoom, coverTexture, footprint, overflowAxes, startPosition, wallGaps } from './placementLayout.js'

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
