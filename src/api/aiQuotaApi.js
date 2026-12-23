import { api } from './client.js'

// 오늘(한국 시각) 남은 AI 이용 횟수 (F-COM-04)
//   GET /api/ai/quota → [{ featureType, dailyLimit, remaining }]  한도가 있는 기능만 온다(AI 검색은 서버에 한도가 없다)
const names = { AI_SEARCH: 'search', FITTING: 'fitting', FURNITURE_PLACEMENT: 'placement' }

/** → { fitting: { limit, remaining }, placement: … } */
export async function fetchAiQuota(_query, options) {
  const rows = await api.get('/ai/quota', options)
  return Object.fromEntries(rows.map((r) => [names[r.featureType] ?? r.featureType, { limit: r.dailyLimit, remaining: r.remaining }]))
}
