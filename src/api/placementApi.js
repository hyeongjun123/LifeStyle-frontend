import { api } from './client.js'
import { parsePlacementResult } from '../utils/placementPhoto.js'

// 가구 배치 (F-03/F-04, F-FUR-01~10) 서버 연결. 형식은 팀 문서 '가구배치_3D_프론트_20261221.md' 3장을 따른다
//   GET  /api/placements/products → 배치 이미지가 있는 가구 옵션 목록 (옵션 한 줄씩, 페이지 없음)
//   POST /api/placements/size-check { optionId, spaceWidth, spaceDepth, spaceHeight } (mm, 저장 안 함)
//        → { result: FIT|OVER|UNKNOWN, furnitureWidth·Depth·Height, widthMargin·depthMargin·heightMargin }
//   POST /api/placements (multipart: roomImage, optionId, spaceWidth·Depth·Height, floorPoints 8개) → 202 { requestKey, status: PENDING }
//   GET  /api/placements/{requestKey} → { requestKey, status: PENDING|PROCESSING|COMPLETED|FAILED, resultUrl, message }
//   GET  /api/placements/{requestKey}/result → 깊이 지도·바닥 정보·roomUrl(JSON). 한 번만 받을 수 있고 다시 부르면 410 AI_RESULT_GONE
//   GET  /api/placements/{requestKey}/room → 방 메시 GLB(16~25MB). 한 번만 받을 수 있다. 실패하면 깊이 지도로 대체 메시를 그린다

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

/** 사진으로 방 만들기 요청. points: 바닥 네 점 [{ x, y }] (사진 비율 0~1, 뒤 왼쪽 → 뒤 오른쪽 → 앞 오른쪽 → 앞 왼쪽) */
export async function requestPlacement({ file, optionId, space, points }) {
  const form = new FormData()
  form.append('roomImage', file)
  form.append('optionId', optionId)
  form.append('spaceWidth', Number(space.width))
  form.append('spaceDepth', Number(space.depth))
  form.append('spaceHeight', Number(space.height))
  for (const p of points) {
    form.append('floorPoints', p.x)
    form.append('floorPoints', p.y)
  }
  const { requestKey } = await api.post('/placements', form)
  return { requestKey }
}

export async function placementStatus(requestKey) {
  const { status, message } = await api.get(`/placements/${encodeURIComponent(requestKey)}`)
  return { status, message: message ?? null }
}

/** 결과는 한 번만 받는다. 받자마자 풀어서 화면 상태에 둔다 */
export async function placementResult(requestKey) {
  return parsePlacementResult(await api.get(`/placements/${encodeURIComponent(requestKey)}/result`))
}

const ROOM_PATH = /^\/api\/placements\/[\w-]+\/room$/

/**
 * 방 메시 GLB를 한 번 받는다. onProgress({ loaded, total })로 받은 양을 알린다(total은 모르면 0).
 * 받지 못하면(410, 네트워크 오류, 이상한 주소) 오류 대신 null — 화면은 대체 메시로 그리고 따로 알리지 않는다.
 */
export async function placementRoom(roomUrl, onProgress) {
  if (!ROOM_PATH.test(roomUrl ?? '')) return null // 우리 서버의 방 메시 주소만 받는다
  try {
    const res = await fetch(roomUrl, { credentials: 'include' })
    if (!res.ok) return null
    const total = Number(res.headers.get('Content-Length')) || 0
    if (!res.body) return await res.arrayBuffer()
    const reader = res.body.getReader()
    const chunks = []
    let loaded = 0
    onProgress?.({ loaded, total })
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      loaded += value.length
      onProgress?.({ loaded, total })
    }
    const bytes = new Uint8Array(loaded)
    let at = 0
    for (const c of chunks) { bytes.set(c, at); at += c.length }
    return bytes.buffer
  } catch {
    return null
  }
}

/**
 * 배치 요청·결과 오류 → 화면이 할 일
 * kind: floor(바닥 다시 찍기) · photo(사진 다시 고르기) · space(크기 고치기) · busy · limit · gone · failed
 */
export function placementErrorOf(error) {
  if (error?.code === 'AI_USAGE_LIMIT_EXCEEDED') return { kind: 'limit' }
  if (error?.code === 'AI_REQUEST_IN_PROGRESS') return { kind: 'busy' }
  if (error?.code === 'AI_RESULT_GONE' || error?.status === 410) return { kind: 'gone' }
  if (error?.code === 'FILE_TOO_LARGE') return { kind: 'photo', message: '사진이 10MB를 넘어요. 더 작은 사진을 골라 주세요.' }
  if (error?.status === 400) {
    const first = (field) => error.errors?.find((e) => e.field === field)?.message
    if (first('floorPoints')) return { kind: 'floor', message: first('floorPoints') }
    if (first('roomImage')) return { kind: 'photo', message: first('roomImage') }
    const { fields, form } = sizeCheckErrors(error)
    if (Object.keys(fields).length) return { kind: 'space', fields }
    return { kind: 'failed', message: form }
  }
  return { kind: 'failed' }
}

/** 배치 화면이 쓰는 서버 작업 묶음 (샘플 로그인이면 data/samplePlacementWork.js) */
export const serverPlacementWork = {
  request: requestPlacement, status: placementStatus, result: placementResult, room: placementRoom, errorOf: placementErrorOf,
}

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
