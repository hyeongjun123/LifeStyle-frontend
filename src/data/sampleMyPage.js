// 마이페이지(U-02) 샘플 데이터. API가 붙으면 바꿀 곳:
// 회원 정보 GET /api/members/me (F-MYP-01), 주문 내역 GET /api/orders (F-MYP-03), 배송지 (F-MYP-06).
import { findSample } from './sampleProducts.js'

export const orderStatusLabel = {
  ORDERED: '주문 완료',
  PREPARING: '배송 준비',
  SHIPPING: '배송 중',
  DELIVERED: '배송 완료',
  CANCELED: '주문 취소',
}
// 마이페이지 상단 요약에 보여 줄 진행 순서 (취소는 요약에서 뺀다)
export const orderStatusFlow = ['ORDERED', 'PREPARING', 'SHIPPING', 'DELIVERED']
// 탈퇴를 막는 진행 중 상태 (F-MYP-05)
export const activeOrderStatuses = ['ORDERED', 'PREPARING', 'SHIPPING']

export const sampleProfile = {
  email: 'sample@example.com',
  name: '김샘플',
  nickname: '샘플 회원',
  phone: '010-0000-0000',
  birthDate: '1995-04-12',
  marketingAgreed: false,
  provider: 'KAKAO',
  joinedAt: '2026-11-02',
}

let nextItemId = 1
const item = (id, quantity, option) => ({ orderItemId: nextItemId++, product: findSample(id), quantity, option })
const shipping = { recipient: '김샘플', phone: '010-0000-0000', address: '서울시 ○○구 ○○로 00, 101동 1001호', request: '문 앞에 놓아 주세요' }
const order = (orderId, orderedAt, status, items, extra = {}) => ({
  orderId, orderedAt, status, items,
  totalAmount: items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
  paymentMethod: '모의 카드 결제',
  paymentStatus: status === 'CANCELED' ? '결제 취소' : '결제 완료',
  shipping,
  ...extra,
})

// 최신순 (F-MYP-03)
export const sampleOrders = [
  order(1042, '2026-12-08', 'ORDERED', [item('jacket', 1, '블랙 / L'), item('denim', 1, '네이비 / 32')]),
  order(1037, '2026-12-05', 'SHIPPING', [item('chair', 1, '브라운')]),
  order(1029, '2026-11-28', 'DELIVERED', [item('shirt', 2, '아이보리 / M')]),
  order(1021, '2026-11-20', 'DELIVERED', [item('table', 1, '브라운')]),
  order(1015, '2026-11-14', 'CANCELED', [item('knit', 1, '아이보리 / L')], { cancelReason: '단순 변심' }),
]
export const findSampleOrder = (id) => sampleOrders.find((o) => String(o.orderId) === String(id))

// 찜 목록 (F-WIS-02, 최신순)
export const sampleWishIds = ['table', 'shirt', 'knit', 'lounge', 'jacket']

export const sampleAddresses = [
  { addressId: 1, label: '집', recipient: '김샘플', phone: '010-0000-0000', address: '서울시 ○○구 ○○로 00, 101동 1001호', isDefault: true },
  { addressId: 2, label: '회사', recipient: '김샘플', phone: '010-0000-0000', address: '서울시 ○○구 ○○대로 00, 7층', isDefault: false },
]
