import { adminCancelReasons, memberCancelReasons, orderStatusLabel, paymentMethods } from '../data/sampleMyPage.js'
import { toLine } from './cartApi.js'
import { api } from './client.js'

const toAddress = (a) => ({
  addressId: a.addressId, label: a.addressName, recipient: a.recipientName, phone: a.recipientPhone,
  postalCode: a.postalCode, address: a.address, detailAddress: a.detailAddress ?? '', isDefault: a.isDefault,
})

/**
 * F-ORD-01 주문서. 서버가 지금 가격과 판매 상태로 다시 계산한다 (저장하지 않음).
 * path는 CART(장바구니) | DIRECT(바로 구매), items는 [{ optionId, quantity }]
 */
export async function previewOrder({ path, items }, options) {
  const p = await api.post('/orders/preview', { path, items }, options)
  return {
    requestId: p.requestId, // 결제할 때 그대로 보낸다. 결제 버튼을 두 번 눌러도 주문이 하나만 생긴다
    lines: p.items.map(toLine),
    amount: p.totalAmount,
    orderable: p.orderable,
    addresses: p.addresses.map(toAddress),
  }
}

/** F-ORD-03 모의 결제. 성공하면 주문 번호. 같은 requestId로 다시 보내면 이미 만든 주문의 번호를 준다 */
export async function createOrder({ requestId, path, items, shipping, paymentMethod, saveAddress, setDefault }) {
  const order = await api.post('/orders', {
    requestId, path, items,
    recipientName: shipping.recipient, recipientPhone: shipping.phone, postalCode: shipping.postalCode,
    address: shipping.address, detailAddress: shipping.detailAddress, deliveryRequest: shipping.request,
    paymentMethod, saveAddress, setDefault,
  })
  return order.orderId
}

const toItem = (i) => ({
  orderItemId: i.orderItemId,
  product: { id: i.productId, name: i.productName, imageUrl: i.imageUrl }, // 상품이 없어졌으면 id와 사진이 null
  option: i.optionName, quantity: i.quantity, unitPrice: i.unitPrice, // 이름·옵션·단가는 주문 당시 값
  review: i.reviewId ? { reviewId: i.reviewId, rating: i.reviewRating } : null,
  reviewable: i.reviewable ?? false, // 주문 상세에만 있다: 배송 완료 + 리뷰 없음 + 삭제되지 않은 상품
})
const toOrder = (o) => ({
  orderId: o.orderId, orderedAt: o.createdAt.slice(0, 10), status: o.orderStatus,
  totalAmount: o.totalAmount, cancelable: o.cancelable, items: o.items.map(toItem),
})

/** 취소 사유 글자. 관리자가 취소했으면 앞에 "관리자 취소"를 붙인다 */
function cancelText({ canceledBy, cancelReason, reasonDetail }) {
  const admin = canceledBy === 'ADMIN'
  const reason = (admin ? adminCancelReasons : memberCancelReasons).find((r) => r.code === cancelReason)
  const label = cancelReason === 'OTHER' ? '기타' : reason?.label ?? cancelReason
  return [admin && '관리자 취소', label, reasonDetail].filter(Boolean).join(' · ') || '알 수 없음'
}

const toDetail = (o) => ({
  ...toOrder(o),
  paymentMethod: `${paymentMethods.find((m) => m.code === o.payment?.paymentMethod)?.label ?? '모의 결제'} (모의 결제)`,
  paymentStatus: o.payment?.paymentStatus === 'CANCELED' ? '결제 취소' : '결제 완료',
  shipping: {
    recipient: o.shipping.recipientName, phone: o.shipping.recipientPhone, postalCode: o.shipping.postalCode,
    address: o.shipping.address, detailAddress: o.shipping.detailAddress, request: o.shipping.deliveryRequest,
  },
  cancelReason: o.cancel ? cancelText(o.cancel) : null,
})

/** F-MYP-03 내 주문 내역 (최신순). status가 비어 있으면 전체 */
export async function fetchOrders({ status, page = 1, size = 10 }, options) {
  const p = await api.get('/orders', { ...options, params: { status, page, size } })
  return { items: p.items.map(toOrder), totalPages: p.totalPages, total: p.totalElements }
}

/** 상태별 주문 수 { ORDERED: 1, … }. 개수만 주는 API가 없어서 상태마다 1건씩 조회해 전체 개수를 읽는다 */
export async function fetchOrderCounts(query, options) {
  const statuses = Object.keys(orderStatusLabel)
  const pages = await Promise.all(statuses.map((status) => fetchOrders({ status, size: 1 }, options)))
  return Object.fromEntries(statuses.map((status, i) => [status, pages[i].total]))
}

/** F-ORD-04 주문 결과 · F-MYP-04 주문 상세. 남의 주문은 403, 없는 주문은 404 */
export const fetchOrder = async ({ orderId }, options) => toDetail(await api.get(`/orders/${encodeURIComponent(orderId)}`, options))

/** F-ORD-05 주문 전체 취소. 주문 완료 상태가 아니면 409 */
export const cancelOrder = async (orderId, { cancelReason, reasonDetail }) =>
  toDetail(await api.post(`/orders/${orderId}/cancel`, { cancelReason, reasonDetail }))
