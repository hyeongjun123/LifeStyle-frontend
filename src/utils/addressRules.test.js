import { expect, it } from 'vitest'
import { addressFailure, validateAddress } from './addressRules.js'

const address = { recipient: '김', phone: '01012345678', postalCode: '06236', address: '테헤란로 1' }

it('받는 분, 연락처, 우편번호, 주소가 있어야 한다', () => {
  expect(validateAddress(address)).toEqual({})
  expect(validateAddress({ ...address, phone: '02-123-4567' })).toEqual({})
  expect(Object.keys(validateAddress({ recipient: ' ', phone: '1234', postalCode: '123', address: '' })))
    .toEqual(['recipient', 'phone', 'postalCode', 'address'])
})

it('저장 실패는 고칠 수 있는 칸에, 나머지는 form에 담는다', () => {
  expect(addressFailure({ status: 400, errors: [{ field: 'addressName', message: '80자까지' }] })).toEqual({ label: '80자까지' })
  expect(addressFailure({ status: 409, message: '최대 10개', errors: [] })).toEqual({ form: '최대 10개' })
  expect(addressFailure({ status: 502 }).form).toContain('확인하지 못했어요')
})
