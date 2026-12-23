import { api } from './client.js'

// 관리자 AI 운영 정책 (F-ADM-16). 서버가 실제로 지키는 값만 온다: AI 검색·가상 피팅·가구 배치의 회원 하루 한도
//   GET /api/admin/ai-policy → [{ policyCode, policyValue, unitName, min, max, updatedAt }]
//   PUT /api/admin/ai-policy [{ policyCode, policyValue }] → 바뀐 뒤 전체. 범위 밖이면 400이고 errors의 field가 정책 코드다
const labels = { DAILY_LIMIT_AI_SEARCH: 'AI 검색', DAILY_LIMIT_FITTING: '가상 피팅', DAILY_LIMIT_PLACEMENT: '가구 배치 (사진으로 방 만들기)' }

const toPolicy = (p) => ({
  code: p.policyCode, label: labels[p.policyCode] ?? p.policyCode, value: p.policyValue, unit: p.unitName,
  min: p.min, max: p.max, updatedAt: p.updatedAt,
})

export async function fetchAiPolicies(_query, options) {
  return (await api.get('/admin/ai-policy', options)).map(toPolicy)
}

/** values: { 정책 코드: 숫자 } 중 바꿀 것만 */
export async function updateAiPolicies(values) {
  const body = Object.entries(values).map(([policyCode, policyValue]) => ({ policyCode, policyValue }))
  return (await api.put('/admin/ai-policy', body)).map(toPolicy)
}
