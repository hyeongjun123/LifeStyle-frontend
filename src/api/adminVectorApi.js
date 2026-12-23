import { toMinute } from './adminMemberApi.js'
import { api } from './client.js'

// 관리자 AI 검색 벡터 (F-DAT-05·07). 벡터가 있는 상품만 AI 검색에 나온다
//   POST /api/admin/vectors/bulk → { alreadySaved, queued }  아직 등록 안 된 판매 상품을 대기에 넣는다. 만드는 일은 서버가 뒤에서 한다(10초마다 10개)
//   GET  /api/admin/vectors/sync-status?status=&page=&size= → { pending, done, failed, notRegistered, products: 페이지 }
//   POST /api/admin/vectors/{productId}/retry → 204  대기로 돌린다. 등록 안 된 상품은 404

/** 서버 오류 원문(긴 영어·JSON) → 표에 넣을 짧은 이유 */
export function vectorErrorText(raw) {
  if (!raw) return null
  if (/API[_ ]KEY/i.test(raw)) return 'Gemini API 키가 올바르지 않아요'
  if (/\b429\b|RESOURCE_EXHAUSTED/.test(raw)) return 'Gemini 이용 한도를 넘었어요'
  const first = raw.split('\n')[0]
  return first.length > 80 ? `${first.slice(0, 80)}…` : first
}

const toJob = (j) => ({
  productId: j.productId, productName: j.productName, type: j.operationType, status: j.syncStatus,
  retryCount: j.retryCount, error: vectorErrorText(j.errorMessage), errorDetail: j.errorMessage, updatedAt: toMinute(j.updatedAt),
  nextRetryAt: j.nextRetryAt && toMinute(j.nextRetryAt), // 실패했는데 null이면 자동으로는 더 하지 않는다
})

export async function fetchVectorStatus({ status, page = 1, size = 20 }, options) {
  const r = await api.get('/admin/vectors/sync-status', { ...options, params: { status, page, size } })
  return {
    counts: { NONE: r.notRegistered, PENDING: r.pending, DONE: r.done, FAILED: r.failed },
    items: r.products.items.map(toJob), totalPages: r.products.totalPages,
  }
}

export const registerMissingVectors = () => api.post('/admin/vectors/bulk')

export const retryVector = (productId) => api.post(`/admin/vectors/${productId}/retry`)
