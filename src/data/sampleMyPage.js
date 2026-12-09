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

const item = (id, quantity, option) => ({ product: findSample(id), quantity, option })

export const sampleOrders = [
  { orderId: 1042, orderedAt: '2026-12-08', status: 'ORDERED', totalAmount: 268000,
    items: [item('jacket', 1, '블랙 / L'), item('denim', 1, '네이비 / 32')] },
  { orderId: 1037, orderedAt: '2026-12-05', status: 'SHIPPING', totalAmount: 249000,
    items: [item('chair', 1, '브라운')] },
  { orderId: 1029, orderedAt: '2026-11-28', status: 'DELIVERED', totalAmount: 158000,
    items: [item('shirt', 2, '아이보리 / M')] },
  { orderId: 1021, orderedAt: '2026-11-20', status: 'DELIVERED', totalAmount: 389000,
    items: [item('table', 1, '브라운')] },
  { orderId: 1015, orderedAt: '2026-11-14', status: 'CANCELED', totalAmount: 99000,
    items: [item('knit', 1, '아이보리 / L')] },
]

export const sampleAddresses = [
  { addressId: 1, label: '집', recipient: '김샘플', phone: '010-0000-0000', address: '서울시 ○○구 ○○로 00, 101동 1001호', isDefault: true },
  { addressId: 2, label: '회사', recipient: '김샘플', phone: '010-0000-0000', address: '서울시 ○○구 ○○대로 00, 7층', isDefault: false },
]
