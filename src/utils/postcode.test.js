import { expect, it } from 'vitest'
import { toAddress } from './postcode.js'

const base = { zonecode: '06236', address: '서울 강남구 테헤란로 1', roadAddress: '서울 강남구 테헤란로 1', jibunAddress: '서울 강남구 역삼동 1', userSelectedType: 'R', bname: '역삼동', buildingName: '', apartment: 'N' }

it('도로명 주소에는 동 이름을 붙인다', () => {
  expect(toAddress(base)).toEqual({ postalCode: '06236', address: '서울 강남구 테헤란로 1 (역삼동)' })
})

it('아파트면 건물 이름도 붙인다', () => {
  expect(toAddress({ ...base, apartment: 'Y', buildingName: '한빛아파트' }).address).toBe('서울 강남구 테헤란로 1 (역삼동, 한빛아파트)')
})

it('동 이름이 없으면 괄호를 붙이지 않는다', () => {
  expect(toAddress({ ...base, bname: '' }).address).toBe('서울 강남구 테헤란로 1')
  expect(toAddress({ ...base, bname: '백암리' }).address).toBe('서울 강남구 테헤란로 1')
})

it('지번 주소를 고르면 지번 주소를 쓴다', () => {
  expect(toAddress({ ...base, userSelectedType: 'J' })).toEqual({ postalCode: '06236', address: '서울 강남구 역삼동 1' })
  expect(toAddress({ ...base, userSelectedType: 'J', jibunAddress: '', autoJibunAddress: '서울 강남구 역삼동 2' }).address).toBe('서울 강남구 역삼동 2')
})
