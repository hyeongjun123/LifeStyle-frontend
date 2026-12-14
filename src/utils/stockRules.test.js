import { expect, it } from 'vitest'
import { stockError } from './stockRules.js'

it('재고는 0부터 1,000,000까지의 정수만 받는다', () => {
  expect(['0', '12', ' 7 ', '1000000'].map(stockError)).toEqual([null, null, null, null])
  expect(['', '-1', '1.5', 'abc', '1e3'].every((v) => stockError(v) === '0 이상의 정수로 입력해 주세요.')).toBe(true)
  expect(stockError('1000001')).toBe('1,000,000개까지 입력할 수 있어요.')
})
