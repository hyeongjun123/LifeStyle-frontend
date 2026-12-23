import { expect, it } from 'vitest'
import { particle } from './particle.js'

it('마지막 글자의 받침에 맞는 조사를 고른다', () => {
  expect(particle('슬링 체어', '을/를')).toBe('를')
  expect(particle('오크 식탁', '을/를')).toBe('을')
  expect(particle('바 스툴 4개 세트', '은/는')).toBe('는')
  expect(particle('커피 테이블', '이에요/예요')).toBe('이에요')
})

it('으로/로는 ㄹ 받침이면 로를 쓴다', () => {
  expect(['배송 중', '배송 완료', '겨울'].map((w) => particle(w, '으로/로'))).toEqual(['으로', '로', '로'])
})

it('숫자는 읽는 소리로, 괄호와 따옴표는 건너뛰고 정한다', () => {
  expect([10, 12, 13, 14].map((n) => particle(n, '을/를'))).toEqual(['을', '를', '을', '를'])
  expect(particle('소파 (대형)', '을/를')).toBe('을')
})

it('읽는 법을 알 수 없으면 둘 다 보여 준다', () => {
  expect(particle('Chair', '을/를')).toBe('을(를)')
  expect(particle('Slim Fit', '으로/로')).toBe('(으)로')
  expect(particle('', '을/를')).toBe('을(를)')
})
