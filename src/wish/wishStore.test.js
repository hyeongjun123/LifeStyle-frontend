import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('react', () => ({ useSyncExternalStore: (_subscribe, read) => read() }))

const reply = (status, body) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const page = (ids, totalPages = 1) => reply(200, { items: ids.map((productId) => ({ product: { productId } })), totalPages, totalElements: ids.length })

let store, calls, server
beforeEach(async () => {
  vi.resetModules()
  calls = []
  server = (method) => (method === 'GET' ? page([5, 3]) : reply(204))
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method }) => { calls.push(`${method} ${url}`); return server(method, url) })
  store = await import('./wishStore.js')
})
afterEach(() => vi.unstubAllGlobals())

const ids = () => [...store.useWishState().ids]
const open = async (status = 'ready') => {
  store.openWish({ loggedIn: true, memberId: 2 })
  await vi.waitFor(() => expect(store.useWishState().status).toBe(status))
  calls = []
}

it('찜한 상품 번호를 모든 페이지에서 불러온다', async () => {
  server = (_method, url) => (url.includes('page=1') ? page([9, 8], 2) : page([7], 2))
  await open()
  expect(ids()).toEqual([9, 8, 7])
})

it('찜하면 하트를 먼저 바꾸고 저장한다. 다시 누르면 해제한다', async () => {
  await open()
  const saving = store.toggleWish({ id: 7 })
  await vi.waitFor(() => expect(ids()).toEqual([7, 5, 3]))
  expect(await saving).toBe(true)
  await store.toggleWish({ id: 5 })
  expect(ids()).toEqual([7, 3])
  expect(calls).toEqual(['POST /api/wishlist/7', 'DELETE /api/wishlist/5'])
})

it('AI 검색의 샘플 상품은 실제 상품 번호로 찜한다', async () => {
  await open()
  await store.toggleWish({ id: 'a020', productNo: 120 })
  expect(calls).toEqual(['POST /api/wishlist/120'])
})

it('저장하는 동안 여러 번 누르면 마지막 상태로 맞춘다', async () => {
  await open()
  await Promise.all([store.toggleWish({ id: 7 }), store.toggleWish({ id: 7 })])
  expect(ids()).toEqual([5, 3])
  expect(calls.at(-1)).not.toBe('POST /api/wishlist/7')
})

it('저장하지 못하면 안내하고 서버 상태로 되돌린다', async () => {
  await open()
  server = (method) => (method === 'GET' ? page([5, 3]) : reply(404, { code: 'PRODUCT_NOT_FOUND', message: 'x' }))
  expect(await store.toggleWish({ id: 7 })).toBe(false)
  expect(ids()).toEqual([5, 3])
  expect(store.useWishState().message).toContain('판매가 끝난')
})

it('쓰는 중에 서버가 끊기면 샘플로 바꾸지 않고 누르기 전으로 되돌린다', async () => {
  await open()
  server = () => reply(502, null)
  expect(await store.toggleWish({ id: 7 })).toBe(false)
  expect(store.useWishState()).toMatchObject({ source: 'server', status: 'ready' })
  expect(ids()).toEqual([5, 3])
})

it('로그아웃하면 비우고, 이전 회원의 늦은 응답은 버린다', async () => {
  let answer
  server = () => new Promise((r) => { answer = () => r(page([1])) })
  store.openWish({ loggedIn: true, memberId: 2 })
  await vi.waitFor(() => expect(answer).toBeTypeOf('function'))
  store.openWish({ loggedIn: false })
  answer()
  await new Promise((r) => setTimeout(r))
  expect(store.useWishState()).toMatchObject({ source: 'none' })
  expect(await store.toggleWish({ id: 1 })).toBe(false)
})

it('샘플 로그인은 서버를 부르지 않는다', async () => {
  store.openWish({ loggedIn: true, memberId: 0 })
  const before = store.sampleWishlist({}).total
  const first = store.sampleWishlist({}).items[0]
  expect(await store.toggleWish(first)).toBe(true)
  expect(store.sampleWishlist({}).total).toBe(before - 1)
  expect(calls).toEqual([])
})
