import { describe, expect, it } from 'vitest'
import { floorProblem, suggestSize } from './floorCheck.js'

const at = (...pairs) => pairs.map(([x, y]) => ({ x, y }))
// 실제 사진으로 서버에 보냈던 점과 결과
const rug = at([0.347, 0.612], [0.813, 0.615], [0.97, 0.971], [0.229, 0.971]) // 러그 네 귀퉁이, 통과
const rugAspect = 940 / 1260
const guessed = at([0.42, 0.66], [0.62, 0.66], [0.645, 0.9], [0.355, 0.9]) // 어림으로 찍은 바닥, 거절
const hidden = at([0.261, 0.6096], [0.7749, 0.6188], [0.9171, 0.7827], [0.0532, 0.7827]) // 조리대에 가린 바닥

describe('서버와 같은 판정', () => {
  it('서버가 받아 준 점과 크기는 문제가 없다', () => {
    expect(floorProblem(rug, { width: 2000, depth: 2400 }, rugAspect)).toBeNull()
  })

  it('서버가 거절한 이유와 같다', () => {
    expect(floorProblem(guessed, { width: 1800, depth: 2500 }, 0.75)).toBe('height') // 카메라 위치를 계산할 수 없습니다
    expect(floorProblem(hidden, { width: 2000, depth: 2400 }, 0.75)).toBe('shape') // 바닥 모양을 계산할 수 없습니다
  })

  it('점 순서가 뒤집히면 order', () => {
    expect(floorProblem([rug[1], rug[0], rug[3], rug[2]], { width: 2000, depth: 2400 }, rugAspect)).toBe('order')
  })
})

describe('맞는 크기 어림', () => {
  it('가로를 알면 그 가로에 맞는 깊이를 준다', () => {
    const size = suggestSize(rug, rugAspect, 2000)
    expect(size.width).toBe(2000)
    expect(floorProblem(rug, size, rugAspect)).toBeNull()
  })

  it('가로를 모르면 사람이 서서 찍은 높이로 가로까지 어림한다', () => {
    const size = suggestSize(rug, rugAspect)
    expect(floorProblem(rug, size, rugAspect)).toBeNull()
    expect(size.width).toBeGreaterThan(1000)
    expect(size.width).toBeLessThan(4000)
  })

  it('직사각형으로 볼 수 없는 점이면 권하지 않는다', () => {
    expect(suggestSize(at([0.1, 0.5], [0.9, 0.7], [0.6, 0.8], [0.2, 0.95]), 0.75)).toBeNull()
  })
})
