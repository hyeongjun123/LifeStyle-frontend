import { describe, expect, it } from 'vitest'
import { checkoutFailure, validateCheckout } from './checkoutRules.js'

const direct = { recipient: '김', phone: '010-1234-5678', postalCode: '06236', address: '테헤란로 1', detailAddress: '' }
const form = { mode: 'direct', selected: null, direct, requestChoice: '', requestText: '', payment: 'CARD' }

describe('주문서 입력 검사', () => {
  it('다 채우면 오류가 없고, 상세 주소와 요청사항은 비워도 된다', () => {
    expect(validateCheckout(form)).toEqual({})
  })
  it('우편번호는 숫자 5자리여야 한다', () => {
    for (const postalCode of ['', '1234', 'abcde']) {
      expect(validateCheckout({ ...form, direct: { ...direct, postalCode } })).toHaveProperty('postalCode')
    }
  })
  it('저장된 배송지를 쓰면 직접 입력 칸은 검사하지 않는다', () => {
    expect(validateCheckout({ ...form, mode: 'saved', selected: { addressId: 1 }, direct: { ...direct, address: '' } })).toEqual({})
    expect(validateCheckout({ ...form, mode: 'saved' })).toHaveProperty('saved')
  })
})

describe('결제 실패 안내', () => {
  const lines = [{ product: { name: '크루넥' } }, { product: { name: '데님' } }]
  it('입력칸 오류는 그 칸에 보여 준다', () => {
    expect(checkoutFailure({ status: 400, errors: [{ field: 'recipientPhone', message: '형식 오류' }] }, lines))
      .toEqual({ errors: { phone: '형식 오류' }, failure: '입력한 내용을 확인해 주세요.' })
  })
  it('상품 오류는 어떤 상품인지 함께 알려 준다', () => {
    const { failure } = checkoutFailure({ status: 409, errors: [{ field: 'items[1].quantity', message: '남은 재고는 1개입니다.' }] }, lines)
    expect(failure).toBe('‘데님’ 남은 재고는 1개입니다.')
  })
  it('가격이 바뀌었으면 바뀐 금액과 다시 결제하라는 안내를 보여 준다', () => {
    const error = { status: 409, code: 'PRICE_CHANGED', errors: [{ field: 'expectedTotalAmount', message: '결제 금액이 1,000원에서 2,000원으로 바뀌었습니다.' }] }
    expect(checkoutFailure(error, lines)).toEqual({ errors: {}, failure: '결제 금액이 1,000원에서 2,000원으로 바뀌었습니다. 금액을 확인하고 다시 결제해 주세요.' })
  })
  it('결과를 알 수 없는 오류는 다시 눌러도 된다고 알려 준다', () => {
    expect(checkoutFailure({ status: 0, message: 'x' }, lines).failure).toContain('한 번만')
  })
})
