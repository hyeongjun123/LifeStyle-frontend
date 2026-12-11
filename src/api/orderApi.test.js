import { afterEach, expect, it, vi } from 'vitest'
import { createOrder, fetchOrder, previewOrder } from './orderApi.js'

afterEach(() => vi.unstubAllGlobals())

let sent
function mockServer(body) {
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, options) => {
    sent = { method: options.method, url, body: options.body && JSON.parse(options.body) }
    return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
  })
}

it('주문서는 옵션 번호와 수량만 보내고, 서버가 계산한 금액과 배송지를 받는다', async () => {
  mockServer({
    requestId: 'r1', totalAmount: 60000, orderable: true,
    items: [{ cartItemId: null, productId: 96, productName: '크루넥', brandName: null, imageUrl: '/a.jpg', optionId: 264, optionName: '화이트 / S',
      basePrice: 29000, priceAdjustment: 1000, quantity: 2, stock: 5, status: 'AVAILABLE' }],
    addresses: [{ addressId: 3, addressName: '집', recipientName: '김', recipientPhone: '010-1234-5678', postalCode: '06236', address: '테헤란로 1', detailAddress: null, isDefault: true }],
  })
  const order = await previewOrder({ path: 'DIRECT', items: [{ optionId: 264, quantity: 2 }] })
  expect(sent).toEqual({ method: 'POST', url: '/api/orders/preview', body: { path: 'DIRECT', items: [{ optionId: 264, quantity: 2 }] } })
  expect(order).toMatchObject({
    requestId: 'r1', amount: 60000, lines: [{ optionId: 264, quantity: 2, soldOut: false, product: { id: 96, name: '크루넥' } }],
    addresses: [{ addressId: 3, label: '집', recipient: '김', postalCode: '06236', detailAddress: '', isDefault: true }],
  })
})

it('결제는 주문서에서 받은 요청 ID와 배송지를 서버 이름으로 바꿔 보낸다', async () => {
  mockServer({ orderId: 144 })
  const orderId = await createOrder({
    requestId: 'r1', path: 'CART', items: [{ optionId: 264, quantity: 2 }], paymentMethod: 'CARD', saveAddress: true, setDefault: false,
    shipping: { recipient: '김', phone: '01012345678', postalCode: '06236', address: '테헤란로 1', detailAddress: '', request: '문 앞' },
  })
  expect(orderId).toBe(144)
  expect(sent.body).toEqual({
    requestId: 'r1', path: 'CART', items: [{ optionId: 264, quantity: 2 }], recipientName: '김', recipientPhone: '01012345678', postalCode: '06236',
    address: '테헤란로 1', detailAddress: '', deliveryRequest: '문 앞', paymentMethod: 'CARD', saveAddress: true, setDefault: false,
  })
})

it('주문 결과를 화면이 쓰는 모양으로 바꾼다', async () => {
  mockServer({
    orderId: 144, totalAmount: 60000, items: [{ productName: '크루넥' }, { productName: '데님' }], payment: { paymentMethod: 'KAKAO_PAY' },
    shipping: { recipientName: '김', recipientPhone: '010-1234-5678', postalCode: '06236', address: '테헤란로 1', detailAddress: null, deliveryRequest: null },
  })
  expect(await fetchOrder({ orderId: '144' })).toMatchObject({ orderId: 144, itemNames: ['크루넥', '데님'], paymentMethod: 'KAKAO_PAY', shipping: { recipient: '김', request: null } })
  expect(sent.url).toBe('/api/orders/144')
})
