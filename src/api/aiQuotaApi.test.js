import { afterEach, expect, it, vi } from 'vitest'
import { fetchAiQuota } from './aiQuotaApi.js'

afterEach(() => vi.unstubAllGlobals())

it('기능별 한도와 남은 횟수를 화면 이름으로 바꾼다', async () => {
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify([
    { featureType: 'AI_SEARCH', dailyLimit: 20, remaining: 12 },
    { featureType: 'FITTING', dailyLimit: 5, remaining: 3 }, { featureType: 'FURNITURE_PLACEMENT', dailyLimit: 20, remaining: 0 },
  ]), { headers: { 'Content-Type': 'application/json' } }))
  expect(await fetchAiQuota({})).toEqual({ search: { limit: 20, remaining: 12 }, fitting: { limit: 5, remaining: 3 }, placement: { limit: 20, remaining: 0 } })
})
