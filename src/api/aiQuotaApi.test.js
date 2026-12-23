import { afterEach, expect, it, vi } from 'vitest'
import { fetchAiQuota } from './aiQuotaApi.js'

afterEach(() => vi.unstubAllGlobals())

it('기능별 한도와 남은 횟수를 화면 이름으로 바꾼다. 한도가 없는 AI 검색은 들어 있지 않다', async () => {
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify([
    { featureType: 'FITTING', dailyLimit: 5, remaining: 3 }, { featureType: 'FURNITURE_PLACEMENT', dailyLimit: 20, remaining: 0 },
  ]), { headers: { 'Content-Type': 'application/json' } }))
  expect(await fetchAiQuota({})).toEqual({ fitting: { limit: 5, remaining: 3 }, placement: { limit: 20, remaining: 0 } })
})
