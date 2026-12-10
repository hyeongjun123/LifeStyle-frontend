import { beforeEach, describe, expect, it, vi } from 'vitest'

// 장바구니는 파일 안에 담긴 상품을 기억한다. 테스트마다 파일을 새로 불러와 처음 상태에서 시작한다.
let cart
beforeEach(async () => {
  vi.resetModules()
  cart = await import('./sampleCart.js')
})

describe('장바구니 금액과 수량', () => {
  it('단가는 상품 가격에 옵션 추가 금액을 더한 값이다', () => {
    expect(cart.unitPrice({ product: { price: 189000 }, extraPrice: 40000 })).toBe(229000)
  })

  it('총수량은 상품 종류 수가 아니라 수량의 합이다', () => {
    expect(cart.totalQuantity([{ quantity: 1 }, { quantity: 2 }, { quantity: 3 }])).toBe(6)
    expect(cart.totalQuantity([])).toBe(0)
  })
})

describe('장바구니 담기', () => {
  const shirt = { productId: 'a050', option: '아이보리 / S', extraPrice: 0, stock: 3 }

  it('같은 옵션을 더 담으면 이미 담긴 수량과 합쳐서 재고를 넘는지 본다', () => {
    expect(cart.addSampleItem({ ...shirt, quantity: 2 })).toBe(true)
    expect(cart.addSampleItem({ ...shirt, quantity: 2 })).toBe(false) // 2 + 2 > 재고 3
    expect(cart.addSampleItem({ ...shirt, quantity: 1 })).toBe(true) // 2 + 1 = 재고 3
  })

  it('다른 옵션은 따로 센다', () => {
    expect(cart.addSampleItem({ ...shirt, quantity: 3 })).toBe(true)
    expect(cart.addSampleItem({ ...shirt, option: '아이보리 / M', quantity: 3 })).toBe(true)
  })

  it('재고가 많아도 한 옵션은 99개까지만 담는다', () => {
    expect(cart.addSampleItem({ ...shirt, stock: 500, quantity: 99 })).toBe(true)
    expect(cart.addSampleItem({ ...shirt, stock: 500, quantity: 1 })).toBe(false)
  })
})
