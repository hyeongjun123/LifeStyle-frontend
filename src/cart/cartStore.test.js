import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// 화면 대신 읽은 값을 확인할 수 있게 React 훅 자리에 "지금 값 읽기"를 넣는다
vi.mock('react', () => ({ useSyncExternalStore: (_subscribe, read) => read() }))

const row = (patch) => ({
  cartItemId: 1, productId: 96, productName: '크루넥', brandName: '어반데일리', imageUrl: '/images/a.jpg', optionId: 264,
  optionName: '화이트 / S', basePrice: 29000, priceAdjustment: 1000, unitPrice: 30000, quantity: 1, stock: 5,
  status: 'AVAILABLE', purchasable: true, ...patch,
})
const reply = (status, body) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

let store
let calls // 서버가 받은 요청 ['GET /api/cart', …]
let server // 테스트마다 바꿔 끼우는 서버. (method, url, body) => Response
beforeEach(async () => {
  vi.resetModules()
  calls = []
  server = () => reply(200, { items: [row()], totalQuantity: 1 })
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method, body }) => {
    const data = body && JSON.parse(body)
    calls.push(`${method} ${url}${data ? ` ${JSON.stringify(data)}` : ''}`)
    return server(method, url, data)
  })
  store = await import('./cartStore.js')
})
afterEach(() => vi.unstubAllGlobals())

const member = { loggedIn: true, memberId: 2 }
const open = async (who = member) => { store.openCart(who); await vi.waitFor(() => expect(store.useCart().status).toBe('ready')) }

describe('장바구니 열기', () => {
  it('회원이 로그인하면 서버 장바구니를 화면이 쓰는 모양으로 불러온다', async () => {
    await open()
    expect(store.useCart()).toMatchObject({ source: 'server', items: [{
      cartItemId: 1, option: '화이트 / S', extraPrice: 1000, quantity: 1, stock: 5, soldOut: false,
      product: { id: 96, name: '크루넥', price: 29000, imageUrl: '/images/a.jpg' },
    }] })
  })

  it('재고 부족은 품절로 보지 않고, 품절·판매 중지·삭제는 이유를 알려 준다', async () => {
    const statuses = ['NOT_ENOUGH_STOCK', 'SOLD_OUT', 'STOPPED', 'DELETED']
    server = () => reply(200, { items: statuses.map((status, n) => row({ cartItemId: n, status })) })
    await open()
    expect(store.useCart().items.map((i) => [i.soldOut, i.blockedLabel])).toEqual([[false, ''], [true, '품절'], [true, '판매 중지'], [true, '판매 종료']])
  })

  it('개발용 샘플 로그인은 서버를 부르지 않고 샘플을 쓴다', async () => {
    await open({ loggedIn: true, memberId: 0 })
    expect(store.useCart().source).toBe('sample')
    expect(calls).toEqual([])
  })

  it('로그아웃하면 비우고, 그 뒤에 온 이전 회원의 응답은 버린다', async () => {
    let answer
    server = () => new Promise((resolve) => { answer = resolve })
    store.openCart(member)
    store.openCart({ loggedIn: false })
    answer(reply(200, { items: [row()] }))
    await new Promise((r) => setTimeout(r, 0))
    expect(store.useCart()).toMatchObject({ source: 'none', items: [] })
  })

  it('서버 오류는 샘플로 가리지 않고 오류로 알린다', async () => {
    server = () => reply(500, { code: 'INTERNAL_SERVER_ERROR' })
    store.openCart(member)
    await vi.waitFor(() => expect(store.useCart().status).toBe('error'))
    expect(store.useCart().source).toBe('server')
  })
})

describe('담기', () => {
  it('옵션 번호와 수량을 보내고 장바구니를 다시 불러온다', async () => {
    await open()
    await store.addToCart({ optionId: 264, quantity: 2 })
    expect(calls).toEqual(['GET /api/cart', 'POST /api/cart/items {"optionId":264,"quantity":2}', 'GET /api/cart'])
  })

  it('재고를 넘으면 서버가 알려 준 이유를 보여 준다', async () => {
    await open()
    server = () => reply(409, { code: 'OUT_OF_STOCK', message: '재고가 부족합니다.', errors: [{ field: 'quantity', message: '남은 재고는 3개입니다.' }] })
    const error = await store.addToCart({ optionId: 264, quantity: 9 }).catch((e) => e)
    expect(store.cartErrorMessage(error)).toBe('남은 재고는 3개입니다.')
  })

  it('샘플 화면의 상품은 이름과 옵션이 같은 실제 옵션을 찾아 담는다', async () => {
    const { findSample } = await import('../data/sampleProducts.js')
    const sample = findSample('a050')
    const product = (productName) => ({
      productId: sample.productNo, productName, basePrice: 1, colors: [], tagGroups: [], materials: [], measures: [], images: [],
      options: [{ optionId: 77, optionName: '아이보리 / S', price: 1, stock: 3, selectable: true }],
    })
    let name = sample.name
    server = (method, url) => (url.startsWith('/api/products/') ? reply(200, product(name)) : reply(200, { items: [], ...row() }))
    await open()
    await store.addToCart({ quantity: 1, sample: { productId: 'a050', option: '아이보리 / S' } })
    expect(calls).toContain('POST /api/cart/items {"optionId":77,"quantity":1}')

    name = '다른 상품' // 번호가 같아도 이름이 다르면 엉뚱한 상품을 담지 않는다
    await expect(store.addToCart({ quantity: 1, sample: { productId: 'a050', option: '아이보리 / S' } })).rejects.toThrow('실제 상품과 연결되지 않아')
  })
})

describe('수량 변경과 삭제', () => {
  it('저장하는 동안 여러 번 바꾸면 마지막 수량만 이어서 저장한다', async () => {
    await open()
    server = (method, url, body) => reply(200, row({ quantity: body.quantity }))
    const first = store.changeQuantity(1, 2)
    store.changeQuantity(1, 3)
    store.changeQuantity(1, 4)
    expect(store.useCart().items[0].quantity).toBe(4) // 화면은 바로 바뀐다
    await first
    expect(calls.slice(1)).toEqual(['PATCH /api/cart/items/1 {"quantity":2}', 'PATCH /api/cart/items/1 {"quantity":4}'])
    expect(store.useCart().items[0].quantity).toBe(4)
  })

  it('저장하지 못하면 서버에 있는 수량으로 되돌린다', async () => {
    await open()
    server = (method) => (method === 'PATCH' ? reply(409, { errors: [] }) : reply(200, { items: [row({ stock: 1 })] }))
    await expect(store.changeQuantity(1, 5)).rejects.toThrow()
    expect(store.useCart().items[0]).toMatchObject({ quantity: 1, stock: 1 })
  })

  it('고른 항목을 한 번에 지운다', async () => {
    server = () => reply(200, { items: [row(), row({ cartItemId: 2 }), row({ cartItemId: 3 })] })
    await open()
    server = () => reply(204)
    await store.removeFromCart([1, 3])
    expect(decodeURIComponent(calls[1])).toBe('DELETE /api/cart/items?ids=1,3')
    expect(store.useCart().items.map((i) => i.cartItemId)).toEqual([2])
  })
})
