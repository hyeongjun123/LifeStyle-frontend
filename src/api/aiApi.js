import { api } from './client.js'
import { cardMaker, fetchCategories } from './productApi.js'

// AI 상품 검색 (F-AIS-01·10~12) 서버 연결.
//   POST /api/ai/recommendations { question(1~300자) } → { message, products: [상품 카드], reasons: { 상품 번호: 추천 이유 } }
//   AI가 찾은 상품 중에서 골라(최대 5개) 추천 순서와 이유를 준다. AI가 고르지 못하면 reasons가 비고 비슷한 순서로 최대 10개가 온다
//   우리가 파는 물건이 아니거나 맞는 상품이 없으면 products가 빈 배열이고 message에 안내가 온다.
//   빈 문장·300자 초과는 400, AI 장애는 503 AI_SERVICE_UNAVAILABLE.
// 서버는 'AI가 이해한 조건'을 주지 않는다. 화면은 그 부분을 빼고 서버의 message를 보여 준다.
// 이유 없이 찾기만 한 결과는 기억하지 않아서, 다시 검색하면 AI가 다시 고른다.
// 그 밖의 같은 문장은 이 화면에 있는 동안 다시 부르지 않는다(상세에서 돌아와도 같은 결과, 중복 호출 방지).

const sessions = new Map() // 문장 → 결과
const pending = new Map() // 진행 중인 같은 문장 요청은 하나로 묶는다

export class AiSearchError extends Error {
  constructor(code, message) { super(message); this.code = code }
}

/** 서버 오류 → 화면 오류 { code, message } */
export function toAiSearchError(error) {
  if (error?.status === 400) return new AiSearchError('INVALID', error.errors?.[0]?.message ?? error.message ?? '입력한 문장을 확인해 주세요.')
  if (error?.status === 429) return new AiSearchError('AI_LIMIT', '오늘 AI 검색 횟수를 모두 썼어요.')
  if (error?.status === 503 || error?.code === 'AI_SERVICE_UNAVAILABLE') return new AiSearchError('AI_UNAVAILABLE', 'AI가 지금 응답하지 못했어요.')
  if (error?.status === 0) return new AiSearchError('NETWORK', '서버에 연결하지 못했어요.')
  return new AiSearchError('FAILED', 'AI 검색을 하지 못했어요.')
}

/** 서버 응답 → 화면 결과 (샘플 결과와 같은 자리에 같은 이름을 쓴다) */
export function toAiResult(query, response, toCard) {
  const items = (response.products ?? []).map((p, rank) => ({ product: toCard(p), rank, order: rank, reason: response.reasons?.[p.productId] ?? null }))
  return {
    query, message: response.message ?? '', items,
    chips: [], conditions: { outOfScope: false },
    picked: items.some((i) => i.reason), // AI가 직접 골랐다 (아니면 비슷한 순서로 찾기만 한 결과)
    fromServer: true, // 조건·최신순 정렬이 없다
  }
}

export const cachedServerSearch = (query) => sessions.get(query.trim()) ?? null

export function searchAiServer(query) {
  const q = query.trim()
  if (sessions.has(q)) return Promise.resolve(sessions.get(q))
  if (pending.has(q)) return pending.get(q)
  const request = Promise.all([api.post('/ai/recommendations', { question: q }), fetchCategories()])
    .then(([response, roots]) => {
      const result = toAiResult(q, response, cardMaker(roots))
      if (result.picked || !result.items.length) sessions.set(q, result)
      return result
    })
    .catch((error) => { throw toAiSearchError(error) })
    .finally(() => pending.delete(q))
  pending.set(q, request)
  return request
}
