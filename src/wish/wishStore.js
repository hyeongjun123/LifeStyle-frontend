// 찜 상태. 상품 카드·상세·AI 검색의 하트와 찜 개수가 같은 값을 본다 (장바구니의 cartStore와 같은 방식).
// 실제 회원은 서버(source: server), 개발용 샘플 로그인이거나 백엔드가 꺼져 있으면 샘플(source: sample)을 쓴다.
import { useSyncExternalStore } from 'react'
import { isBackendOff } from '../api/client.js'
import { fetchWishIds, saveWish } from '../api/wishApi.js'
import { sampleWishIds } from '../data/sampleMyPage.js'
import { findSample, findSampleByNo } from '../data/sampleProducts.js'

// ids는 찜한 상품 번호 Set (최근에 찜한 순), status는 loading | ready | error, message는 저장하지 못했을 때의 안내
const closed = { source: 'none', status: 'loading', ids: new Set(), message: '' }
let state = closed
let session = 0 // 로그인한 회원이 바뀌면 늘어난다. 이전 회원의 늦은 응답을 버리는 데 쓴다
let opened = Promise.resolve()
const saving = new Map() // 저장 중인 상품 { 상품 번호: { wished: 마지막으로 고른 상태, saved: 서버에 저장된 상태, done: 저장이 끝나는 약속 } }

const listeners = new Set()
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()) }
const withWish = (ids, id, wished) => {
  const rest = [...ids].filter((x) => x !== id)
  return new Set(wished ? [id, ...rest] : rest)
}

/** 찜에 쓰는 실제 상품 번호. 아직 샘플인 AI 검색 상품은 productNo에 들어 있다 */
export const wishId = (product) => product.productNo ?? product.id

async function load() {
  const mine = session
  try {
    let ids = new Set(await fetchWishIds())
    if (mine !== session) return
    saving.forEach((s, id) => { ids = withWish(ids, id, s.wished) }) // 저장 중이면 화면에서 고른 상태를 지킨다
    set({ source: 'server', status: 'ready', ids })
  } catch (error) {
    if (mine !== session) return
    if (state.source === 'server') return // 쓰는 중에 끊겼으면 알고 있던 찜을 그대로 둔다
    if (isBackendOff(error)) openSample()
    else set({ source: 'server', status: 'error' })
  }
}
const openSample = () => set({ source: 'sample', status: 'ready', ids: new Set(sampleWishIds.map((id) => findSample(id)?.productNo).filter(Boolean)) })

/** 로그인 상태가 정해지거나 바뀔 때 부른다 */
export function openWish({ loggedIn, memberId }) {
  session += 1
  saving.clear()
  set(closed)
  opened = Promise.resolve()
  if (!loggedIn) return
  if (memberId === 0) openSample() // 개발용 샘플 로그인
  else opened = load()
}

/** 찜 { source, status, ids, message } */
export const useWishState = () => useSyncExternalStore(subscribe, () => state)

export const closeWishMessage = () => set({ message: '' })

async function save(id, mine) {
  try {
    let target
    do {
      target = saving.get(id).wished
      await saveWish(id, target)
      if (mine !== session) return false
      saving.get(id).saved = target
    } while (saving.get(id).wished !== target) // 저장하는 동안 또 눌렀으면 마지막 상태로 다시 저장한다
    saving.delete(id)
    return true
  } catch (error) {
    if (mine !== session) return false
    set({ ids: withWish(state.ids, id, saving.get(id).saved) }) // 저장된 상태로 되돌린다
    saving.delete(id)
    const reason = error.status === 404 ? '판매가 끝난 상품이라 찜할 수 없어요.' : '찜을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'
    if (error.status !== 401) set({ message: reason }) // 401은 로그인 화면으로 이동한다
    await load()
    return false
  }
}

/** 찜하기·해제. 하트를 먼저 바꾸고 저장한다. 저장됐으면 true, 못 했으면 false(안내는 message) */
export async function toggleWish(product) {
  const asked = session
  await opened // 로그인 직후에 눌러도 이미 찜한 상품인지 알고 바꾼다
  if (asked !== session || state.source === 'none') return false
  const id = wishId(product)
  const wished = !state.ids.has(id)
  set({ ids: withWish(state.ids, id, wished), message: '' })
  if (state.source === 'sample') return true

  const now = saving.get(id)
  if (now) { now.wished = wished; return now.done }
  const entry = { wished, saved: !wished }
  saving.set(id, entry)
  entry.done = save(id, session)
  return entry.done
}

/** 샘플 로그인일 때의 찜 목록 (서버의 fetchWishlist 대신) */
export function sampleWishlist({ page = 1, size = 24 }) {
  const all = [...state.ids].map(findSampleByNo).filter(Boolean).map((p) => ({ ...p, id: p.productNo }))
  return { items: all.slice((page - 1) * size, page * size), total: all.length, totalPages: Math.ceil(all.length / size) }
}
