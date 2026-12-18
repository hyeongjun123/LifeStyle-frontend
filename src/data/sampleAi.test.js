import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { sampleAccountSummary } from './sampleAccount.js'
import { searchAi } from './sampleAi.js'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const run = (query, options) => {
  const request = searchAi(query, options)
  vi.advanceTimersByTime(2000)
  return request
}

it('실제 회원(limited: false)은 샘플 횟수를 깎지도, 막지도 않는다', async () => {
  const before = sampleAccountSummary.aiRemaining
  sampleAccountSummary.aiRemaining = 0
  await expect(run('출근용 셔츠 추천', { limited: false })).resolves.toMatchObject({ query: '출근용 셔츠 추천' })
  expect(sampleAccountSummary.aiRemaining).toBe(0)
  sampleAccountSummary.aiRemaining = before
})

it('샘플 로그인은 횟수를 깎고, 다 쓰면 막는다', async () => {
  const before = sampleAccountSummary.aiRemaining
  sampleAccountSummary.aiRemaining = 1
  await run('검은색 소파')
  expect(sampleAccountSummary.aiRemaining).toBe(0)
  await expect(run('흰색 책상')).rejects.toMatchObject({ code: 'AI_LIMIT' })
  sampleAccountSummary.aiRemaining = before
})
