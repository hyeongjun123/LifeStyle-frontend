import { api } from './client.js'

// 가구 배치 (F-03/F-04, F-FUR-01~10) 서버 연결. 지금은 A단계(가구 고르기 · 방 크기 · 규격 비교)만 쓴다
//   GET  /api/placements/products → 배치 이미지가 있는 가구 옵션 목록 (옵션 한 줄씩, 페이지 없음)
//   POST /api/placements/size-check { optionId, spaceWidth, spaceDepth, spaceHeight } (mm, 저장 안 함)
//        → { result: FIT|OVER|UNKNOWN, furnitureWidth·Depth·Height, widthMargin·depthMargin·heightMargin }
// 배치 요청·상태·결과(3D)는 서버 API가 나오면 붙인다

const num = (v) => (v == null ? null : Number(v))

/** 옵션 한 줄씩 오는 목록을 상품별로 묶는다. 서버가 준 순서(최신 상품 먼저)를 지킨다 */
export function groupPlacementOptions(rows) {
  const products = new Map()
  for (const r of rows) {
    let p = products.get(r.productId)
    if (!p) {
      p = { id: r.productId, detailPath: `/products/${r.productId}`, name: r.productName, brand: r.brandName, type: r.categoryName, options: [] }
      products.set(r.productId, p)
    }
    p.options.push({
      optionId: r.optionId, label: r.optionName, price: r.price, soldOut: Boolean(r.soldOut),
      widthMm: num(r.widthMm), depthMm: num(r.depthMm), heightMm: num(r.heightMm),
      imageUrl: r.placementImageUrl ?? null, modelUrl: r.modelUrl ?? null,
    })
  }
  return [...products.values()].map((p) => ({
    ...p,
    imageUrl: p.options.find((o) => o.imageUrl)?.imageUrl ?? null,
    price: Math.min(...p.options.map((o) => o.price)),
    soldOut: p.options.every((o) => o.soldOut),
  }))
}

// 고르기 목록과 배치 화면이 같은 목록을 쓴다. 한 번 불러온 결과를 다시 쓰고, 실패하면 다음에 다시 시도한다
let catalogRequest = null
export function fetchPlacementCatalog() {
  catalogRequest ??= api.get('/placements/products').then(groupPlacementOptions)
    .catch((error) => { catalogRequest = null; throw error })
  return catalogRequest
}

/** 주소의 상품 번호로 배치할 가구를 찾는다. 목록에 없으면(배치 이미지가 없거나 판매 중지) null */
export async function fetchPlacementProduct({ productId }) {
  const products = await fetchPlacementCatalog()
  return products.find((p) => String(p.id) === String(productId)) ?? null
}

/** 규격 비교 (F-FUR-04). space는 화면의 { width, depth, height } (mm) */
export async function checkPlacementSize({ optionId, space }) {
  const r = await api.post('/placements/size-check', {
    optionId, spaceWidth: Number(space.width), spaceDepth: Number(space.depth), spaceHeight: Number(space.height),
  })
  return toSizeCheck(r)
}

export const toSizeCheck = (r) => ({
  result: r.result,
  furniture: { width: num(r.furnitureWidth), depth: num(r.furnitureDepth), height: num(r.furnitureHeight) },
  margin: { width: num(r.widthMargin), depth: num(r.depthMargin), height: num(r.heightMargin) },
})

// 서버 필드 이름 → 화면 입력칸
const spaceField = { spaceWidth: 'width', spaceDepth: 'depth', spaceHeight: 'height' }

/** 규격 비교 오류 → { fields: { width: '…' }, form: '…' } */
export function sizeCheckErrors(error) {
  if (error?.status !== 400) return { fields: {}, form: '규격을 비교하지 못했어요. 잠시 후 다시 시도해 주세요.' }
  const fields = {}
  let form = ''
  for (const e of error.errors ?? []) {
    const key = spaceField[e.field]
    if (key) fields[key] ??= e.message
    else form ||= e.message
  }
  if (!form && !Object.keys(fields).length) form = error.message ?? '입력한 값을 확인해 주세요.'
  return { fields, form }
}
