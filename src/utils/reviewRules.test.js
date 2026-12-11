import { expect, it } from 'vitest'
import { reviewFailure, validateReview } from './reviewRules.js'

it('평점과 앞뒤 공백을 뺀 10~1,000자 본문이 있어야 한다', () => {
  expect(validateReview({ rating: 5, content: '가'.repeat(10) })).toEqual({})
  expect(validateReview({ rating: 5, content: '가'.repeat(1000) })).toEqual({})
  expect(Object.keys(validateReview({ rating: 0, content: `${' '.repeat(20)}짧아요` }))).toEqual(['rating', 'content'])
})

it('줄바꿈은 서버처럼 2자로 세어 1,000자를 넘지 않게 한다', () => {
  expect(validateReview({ rating: 5, content: `${'가'.repeat(500)}\n${'가'.repeat(499)}` }).content).toContain('1,001자')
})

it('저장 실패는 고칠 수 있는 칸에 보여 준다', () => {
  expect(reviewFailure({ status: 400, errors: [{ field: 'images', message: '3장까지' }] })).toEqual({ photos: '3장까지' })
  expect(reviewFailure({ status: 400, code: 'FILE_TOO_LARGE', errors: [] }).photos).toContain('10MB')
  expect(reviewFailure({ status: 403, message: '권한이 없습니다.', errors: [] })).toEqual({ form: '권한이 없습니다.' })
  expect(reviewFailure({ status: 502, errors: [] }).form).toContain('확인하지 못했어요')
})
