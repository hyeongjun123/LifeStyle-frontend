import { describe, expect, it } from 'vitest'
import { PRODUCT_COLORS } from '../utils/productColors.js'
import { sampleProductList } from './sampleProductList.js'

const search = (conditions) => sampleProductList({ category: 'all', page: 1, size: 100, ...conditions })

describe('샘플 상품 목록의 색상 필터', () => {
  it('이름에 기본색이 들어간 상품을 모두 찾는다', () => {
    const colors = new Set(search({ color: '화이트' }).items.map((p) => p.color))
    expect([...colors].sort()).toEqual(['오프화이트', '화이트', '화이트 오크'])
  })

  it('색상을 고르지 않으면 모든 상품을 보여 준다', () => {
    expect(search({}).total).toBeGreaterThan(search({ color: '화이트' }).total)
  })

  it('기본색은 서버와 같은 18개다', () => {
    expect(new Set(PRODUCT_COLORS).size).toBe(18)
  })
})
