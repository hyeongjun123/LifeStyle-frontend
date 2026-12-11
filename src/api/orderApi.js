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

/** F-ORD-04 주문 결과. 남의 주문은 403, 없는 주문은 404 */
export async function fetchOrder({ orderId }, options) {
  const o = await api.get(`/orders/${orderId}`, options)
  return {
    orderId: o.orderId,
    itemNames: o.items.map((i) => i.productName),
    paymentMethod: o.payment?.paymentMethod,
    totalAmount: o.totalAmount,
    shipping: {
      recipient: o.shipping.recipientName, phone: o.shipping.recipientPhone, postalCode: o.shipping.postalCode,
      address: o.shipping.address, detailAddress: o.shipping.detailAddress, request: o.shipping.deliveryRequest,
    },
  }
}
