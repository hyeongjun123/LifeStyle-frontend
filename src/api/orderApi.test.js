import { afterEach, expect, it, vi } from 'vitest'
import { cancelOrder, createOrder, fetchOrder, fetchOrderCounts, fetchOrders, previewOrder } from './orderApi.js'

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

it('결제는 주문서에서 받은 요청 ID·본 금액과 배송지를 서버 이름으로 바꿔 보낸다', async () => {
  mockServer({ orderId: 144 })
  const orderId = await createOrder({
    requestId: 'r1', path: 'CART', items: [{ optionId: 264, quantity: 2 }], amount: 60000, paymentMethod: 'CARD', saveAddress: true, setDefault: false,
    shipping: { recipient: '김', phone: '01012345678', postalCode: '06236', address: '테헤란로 1', detailAddress: '', request: '문 앞' },
  })
  expect(orderId).toBe(144)
  expect(sent.body).toEqual({
    requestId: 'r1', path: 'CART', items: [{ optionId: 264, quantity: 2 }], recipientName: '김', recipientPhone: '01012345678', postalCode: '06236',
    address: '테헤란로 1', detailAddress: '', deliveryRequest: '문 앞', paymentMethod: 'CARD', saveAddress: true, setDefault: false,
    expectedTotalAmount: 60000,
  })
})

const detail = {
  orderId: 144, createdAt: '2026-12-11T10:20:30', orderStatus: 'ORDERED', totalAmount: 60000, cancelable: true,
  items: [{ orderItemId: 1, productId: null, productName: '크루넥', optionName: '화이트 / S', unitPrice: 30000, quantity: 2, imageUrl: null, reviewId: 7, reviewRating: 4 }],
  shipping: { recipientName: '김', recipientPhone: '010-1234-5678', postalCode: '06236', address: '테헤란로 1', detailAddress: null, deliveryRequest: null },
  payment: { paymentMethod: 'KAKAO_PAY', paymentStatus: 'PAID' }, cancel: null,
}

it('주문 상세를 화면이 쓰는 모양으로 바꾼다', async () => {
  mockServer(detail)
  expect(await fetchOrder({ orderId: '144' })).toMatchObject({
    orderId: 144, orderedAt: '2026-12-11', status: 'ORDERED', cancelable: true, paymentMethod: '카카오페이 (모의 결제)', paymentStatus: '결제 완료',
    items: [{ product: { id: null, name: '크루넥' }, option: '화이트 / S', review: { rating: 4 } }], shipping: { recipient: '김', request: null }, cancelReason: null,
  })
  expect(sent.url).toBe('/api/orders/144')
})

it('주문 내역은 상태와 페이지로 조회하고, 전체일 때는 상태를 보내지 않는다', async () => {
  mockServer({ items: [detail], totalPages: 3, totalElements: 21 })
  expect(await fetchOrders({ status: 'ORDERED', page: 2 })).toMatchObject({ items: [{ orderId: 144 }], totalPages: 3, total: 21 })
  expect(sent.url).toBe('/api/orders?status=ORDERED&page=2&size=10')
  await fetchOrders({ status: '' })
  expect(sent.url).toBe('/api/orders?page=1&size=10')
})

it('상태별 주문 수는 전체 개수로 센다', async () => {
  mockServer({ items: [], totalPages: 0, totalElements: 4 })
  expect(await fetchOrderCounts()).toEqual({ ORDERED: 4, PREPARING: 4, SHIPPING: 4, DELIVERED: 4, CANCELED: 4 })
})

it('취소 사유는 누가 취소했는지에 맞는 글자로 보여 준다', async () => {
  const canceled = (cancel) => mockServer({ ...detail, orderStatus: 'CANCELED', cancelable: false, payment: { paymentMethod: 'CARD', paymentStatus: 'CANCELED' }, cancel })
  canceled({ canceledBy: 'USER', cancelReason: 'CHANGE_OF_MIND', reasonDetail: null })
  expect(await cancelOrder(144, { cancelReason: 'CHANGE_OF_MIND', reasonDetail: null })).toMatchObject({ status: 'CANCELED', paymentStatus: '결제 취소', cancelReason: '단순 변심' })
  expect(sent).toMatchObject({ method: 'POST', url: '/api/orders/144/cancel', body: { cancelReason: 'CHANGE_OF_MIND', reasonDetail: null } })
  canceled({ canceledBy: 'USER', cancelReason: 'OTHER', reasonDetail: '색이 달라요' })
  expect((await fetchOrder({ orderId: 144 })).cancelReason).toBe('기타 · 색이 달라요')
  canceled({ canceledBy: 'ADMIN', cancelReason: 'OUT_OF_STOCK', reasonDetail: '입고 지연' })
  expect((await fetchOrder({ orderId: 144 })).cancelReason).toBe('관리자 취소 · 재고 부족 · 입고 지연')
})
