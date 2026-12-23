import { describe, expect, it } from 'vitest'
import { PRODUCT_COLORS } from '../utils/productColors.js'
import { sampleFilterOptions } from './sampleFilterOptions.js'
import { sampleProductList } from './sampleProductList.js'

const search = (conditions) => sampleProductList({ category: 'all', page: 1, size: 100, ...conditions })

describe('샘플 상품 목록의 색상 필터', () => {
  it('이름에 기본색이 들어간 상품을 모두 찾는다', () => {
    const colors = new Set(search({ color: ['화이트'] }).items.map((p) => p.color))
    expect([...colors].sort()).toEqual(['오프화이트', '화이트', '화이트 오크'])
  })

  it('색상을 고르지 않으면 모든 상품을 보여 준다', () => {
    expect(search({}).total).toBeGreaterThan(search({ color: ['화이트'] }).total)
  })

  it('색상을 여러 개 고르면 하나라도 맞는 상품을 모두 보여 준다', () => {
    const total = (color) => search({ color }).total
    expect(total(['블랙', '네이비'])).toBe(total(['블랙']) + total(['네이비']))
  })

  it('기본색은 서버와 같은 18개다', () => {
    expect(new Set(PRODUCT_COLORS).size).toBe(18)
  })
})

describe('샘플 상품 목록의 브랜드·사이즈·소재 필터', () => {
  it('고른 번호에 맞는 상품만 찾고, 조건을 함께 쓰면 더 좁힌다', () => {
    const brand = search({ brandId: ['3'] })
    const both = search({ brandId: ['3'], sizeId: ['2'], materialId: ['3'] })
    expect(brand.total).toBe(29)
    expect(both.total).toBe(5)
    // 같은 필터에서 더 고르면 넓어지고, 다른 필터와는 함께 만족해야 한다
    expect(search({ brandId: ['3', '4'] }).total).toBeGreaterThan(brand.total)
    expect(search({ category: 'furniture', type: ['소파', '침대'] }).items.every((p) => ['소파', '침대'].includes(p.type))).toBe(true)
  })

  it('가구에는 사이즈 선택지가 없다', () => {
    expect(sampleFilterOptions({ category: 'furniture' }).sizes).toEqual([])
  })
})
