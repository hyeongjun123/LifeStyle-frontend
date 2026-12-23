import { api } from './client.js'

// 오늘(한국 시각) 남은 AI 이용 횟수 (F-COM-04)
//   GET /api/ai/quota → [{ featureType, dailyLimit, remaining }]  AI 검색·가상 피팅·가구 배치
const names = { AI_SEARCH: 'search', FITTING: 'fitting', FURNITURE_PLACEMENT: 'placement' }

/** → { search: { limit, remaining }, fitting: …, placement: … } */
export async function fetchAiQuota(_query, options) {
  const rows = await api.get('/ai/quota', options)
  return Object.fromEntries(rows.map((r) => [names[r.featureType] ?? r.featureType, { limit: r.dailyLimit, remaining: r.remaining }]))
}
