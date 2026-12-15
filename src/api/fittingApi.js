import { api } from './client.js'
import { cardMaker, fetchCategories, fetchProduct } from './productApi.js'
import { outfitIds, pickOutfit, slotOf } from '../data/fittingSlots.js'

// 가상 피팅 (C-03/C-04, F-FIT-01~09) 서버 연결
//   POST /api/fittings (multipart: personImage + optionIds) → 202 { requestKey, status: PENDING }
//   GET  /api/fittings/{requestKey} → { requestKey, status: PENDING|PROCESSING|COMPLETED|FAILED, imageUrl }
//   GET  /api/fittings/{requestKey}/result → PNG. 한 번 받으면 서버가 지워서 다시 부르면 410 AI_RESULT_GONE
// 피팅용 상품 목록 API(/api/fitting/products)는 아직 없어서 의류 목록을 대신 쓴다 (판매 중인 의류는 모두 피팅 이미지가 있다)

const PAGE_SIZE = 100 // 서버 최대

// 상세 응답(productApi.toProduct 모양)에 피팅 화면이 쓰는 값을 더한다
const toFittingProduct = (p) => ({ ...p, imageUrl: p.images[0] ?? null, soldOut: p.saleStatus === 'SOLD_OUT' })

// 옷 고르기 목록. 거의 바뀌지 않으므로 한 번 불러온 결과를 다시 쓴다 (실패하면 다음에 다시 시도)
let catalogRequest = null
async function loadCatalog() {
  const roots = await fetchCategories()
  const clothes = roots.find((c) => c.categoryType === 'CLOTHING')
  if (!clothes) return []
  const toCard = cardMaker(roots)
  const items = []
  for (let page = 1; ; page += 1) {
    const result = await api.get('/products', { params: { categoryId: clothes.categoryId, page, size: PAGE_SIZE } })
    items.push(...result.items)
    if (page >= result.totalPages) break
  }
  return items
    .map((p) => ({ ...toCard(p), category: 'clothes', canTry: true }))
    .filter((p) => slotOf(p.type))
}
export function fetchFittingCatalog() {
  catalogRequest ??= loadCatalog().catch((error) => { catalogRequest = null; throw error })
  return catalogRequest
}

/** 주소의 상품 번호('12,40')로 입어 볼 옷을 불러온다. 없거나 피팅할 수 없는 상품은 뺀다 */
export async function fetchOutfit({ ids }, options) {
  const numbers = outfitIds(ids).filter((id) => /^\d+$/.test(id))
  const products = await Promise.all(numbers.map((id) => fetchProduct(id, options).catch((error) => {
    if (error.status === 404) return null
    throw error
  })))
  return pickOutfit(products.filter(Boolean).map(toFittingProduct))
}

/** 사진과 옵션 번호를 보내 피팅을 요청한다 → { requestKey } */
export async function requestFitting({ optionIds, file }) {
  const form = new FormData()
  form.append('personImage', file)
  for (const id of optionIds) form.append('optionIds', id)
  const { requestKey } = await api.post('/fittings', form)
  return { requestKey }
}

export async function fittingStatus(requestKey) {
  const { status } = await api.get(`/fittings/${encodeURIComponent(requestKey)}`)
  return { status, errorCode: null } // 서버는 실패 이유를 따로 주지 않는다
}

/** 결과 이미지를 한 번 받아 브라우저 안 주소로 만든다. 다 쓰면 URL.revokeObjectURL로 풀어야 한다 */
export async function fittingResult(requestKey) {
  const image = await api.get(`/fittings/${encodeURIComponent(requestKey)}/result`, { blob: true })
  return { imageUrl: URL.createObjectURL(image), position: 'center', local: true }
}

/** 서버 오류 → 화면의 오류 종류. 400이면 서버 문구를 그대로 보여 준다 */
export function fittingErrorOf(error) {
  if (error?.code === 'AI_USAGE_LIMIT_EXCEEDED') return { code: 'LIMIT' }
  if (error?.code === 'AI_REQUEST_IN_PROGRESS') return { code: 'BUSY' } // 다른 창 등에서 이미 처리 중 (409)
  if (error?.code === 'FILE_TOO_LARGE') return { code: 'TOO_LARGE' }
  if (error?.status === 400) return { code: 'INVALID', message: error.errors?.[0]?.message ?? error.message }
  return { code: 'MODEL_FAILED' }
}

/** 피팅 화면이 쓰는 서버 작업 묶음 (샘플 로그인이면 sampleFitting.js의 sampleFittingWork) */
export const serverFittingWork = {
  request: requestFitting, status: fittingStatus, result: fittingResult, errorOf: fittingErrorOf,
  remaining: () => null, // 남은 횟수 API가 아직 없다. 한도를 넘으면 요청할 때 429로 알려 준다
}
