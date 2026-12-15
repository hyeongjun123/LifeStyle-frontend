import { api } from './client.js'

/**
 * F-ADM-13 통계 대시보드. GET /api/admin/dashboard
 * period = today | 7d | 30d | thisMonth | lastMonth, 직접 고르면 'custom'과 from·to(종료일 포함, 2026-12-01 모양).
 * unit = day | month. 응답은 서버 모양 그대로 쓴다 (sampleDashboard도 같은 모양):
 * { period: { from, to, unit }, members, products, orders, categorySales, aiUsages, series }
 */
export function fetchDashboard({ period, from, to, unit }, options) {
  const params = period === 'custom' ? { from, to, unit } : { period, unit }
  return api.get('/admin/dashboard', { ...options, params })
}
