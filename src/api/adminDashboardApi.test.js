import { afterEach, expect, it, vi } from 'vitest'
import { fetchDashboard } from './adminDashboardApi.js'
import { sampleDashboard } from '../data/sampleDashboard.js'

afterEach(() => vi.unstubAllGlobals())

it('기간 이름은 period로, 직접 고른 기간은 from·to로 보낸다', async () => {
  const urls = []
  vi.stubGlobal('fetch', async (url) => { urls.push(url); return new Response('{}', { headers: { 'Content-Type': 'application/json' } }) })
  await fetchDashboard({ period: '30d', unit: 'day' })
  await fetchDashboard({ period: 'custom', from: '2026-12-01', to: '2026-12-10', unit: 'month' })
  expect(urls).toEqual(['/api/admin/dashboard?period=30d&unit=day', '/api/admin/dashboard?from=2026-12-01&to=2026-12-10&unit=month'])
})

it('샘플은 서버 응답과 같은 모양이고, 월별이면 그달 1일로 묶는다', () => {
  const d = sampleDashboard({ period: 'custom', from: '2026-11-20', to: '2026-12-05', unit: 'month' })
  expect(Object.keys(d)).toEqual(['period', 'members', 'products', 'orders', 'categorySales', 'aiUsages', 'series'])
  expect(d.period).toEqual({ from: '2026-11-20', to: '2026-12-05', unit: 'month' })
  expect(Object.keys(d.aiUsages[0])).toEqual(['featureType', 'requestCount', 'callCount', 'successRate', 'averageSeconds', 'totalTokens', 'cost', 'costCurrency'])
  expect(d.aiUsages.at(-1).totalTokens).toBeNull() // 가구 배치는 토큰을 쓰지 않는다
  expect(d.series.map((p) => p.date)).toEqual(['2026-11-01', '2026-12-01'])
  expect(d.series.reduce((s, p) => s + p.orderCount, 0)).toBe(d.orders.orderCount)
})
