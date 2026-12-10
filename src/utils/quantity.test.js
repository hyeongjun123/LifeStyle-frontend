import { describe, expect, it } from 'vitest'
import { maxQuantity, quantityLimitMessage, readQuantity } from './quantity.js'

describe('수량 입력', () => {
  it('적은 숫자를 그대로 읽는다', () => {
    expect(readQuantity('3', 9)).toEqual({ value: 3, over: false })
    expect(readQuantity('9', 9)).toEqual({ value: 9, over: false })
  })

  it.each(['', '0', '-2', '1.5', 'abc'])('"%s"은 수량으로 쓰지 않는다', (text) => {
    expect(readQuantity(text, 9)).toEqual({ value: null, over: false })
  })

  it('재고를 넘으면 살 수 있는 최대 수량으로 맞춘다', () => {
    expect(readQuantity('50', 9)).toEqual({ value: 9, over: true })
  })

  it('최대 수량은 재고와 99개 중 작은 값이다', () => {
    expect(maxQuantity(9)).toBe(9)
    expect(maxQuantity(500)).toBe(99)
    expect(maxQuantity()).toBe(99)
  })

  it('재고가 넉넉하면 재고 대신 99개 제한을 알려 준다', () => {
    expect(quantityLimitMessage(9)).toBe('재고가 9개 남아 있어요.')
    expect(quantityLimitMessage(500)).toBe('한 번에 99개까지 담을 수 있어요.')
    expect(quantityLimitMessage()).toBe('한 번에 99개까지 담을 수 있어요.')
  })
})
