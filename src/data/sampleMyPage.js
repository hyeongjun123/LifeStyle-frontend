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

const sampleProfile = {
  email: 'sample@example.com',
  name: '김샘플',
  nickname: '샘플 회원',
  phone: '010-0000-0000',
  birthDate: '1995-04-12',
  marketingAgreed: false,
  provider: 'KAKAO',
  joinedAt: '2026-11-02',
}
export const sampleMyInfo = () => ({ ...sampleProfile })
export const saveSampleProfile = (values) => { Object.assign(sampleProfile, values) }

let nextItemId = 1
// 단가는 주문 당시 가격(기본 가격 + 옵션 추가 금액)을 복사해 둔다
const item = (id, quantity, option, extraPrice = 0) => {
  const product = findSample(id)
  return { orderItemId: nextItemId++, product, quantity, option, unitPrice: product.price + extraPrice }
}
const shipping = { recipient: '김샘플', phone: '010-0000-0000', address: '서울시 ○○구 ○○로 00, 101동 1001호', request: '문 앞에 놓아 주세요' }
const order = (orderId, orderedAt, status, items, extra = {}) => ({
  orderId, orderedAt, status, items,
  totalAmount: items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
  paymentMethod: '모의 카드 결제',
  paymentStatus: status === 'CANCELED' ? '결제 취소' : '결제 완료',
  shipping,
  ...extra,
})

// 최신순 (F-MYP-03)
export const sampleOrders = [
  order(1042, '2026-12-08', 'ORDERED', [item('a020', 1, '네이비 / L'), item('a030', 1, '블루 / 32')]),
  order(1037, '2026-12-05', 'SHIPPING', [item('f014', 1, '월넛')]),
  order(1029, '2026-11-28', 'DELIVERED', [item('a007', 2, '화이트 / M')]),
  order(1021, '2026-11-20', 'DELIVERED', [item('f001', 1, '오크 / 800')]),
  order(1015, '2026-11-14', 'CANCELED', [item('a050', 1, '아이보리 / L')], { cancelReason: '단순 변심', paymentStatus: '결제 취소' }),
]
export const findSampleOrder = (id) => sampleOrders.find((o) => String(o.orderId) === String(id))

// 찜 목록 (F-WIS-02, 최신순)
export const sampleWishIds = ['f001', 'a007', 'a050', 'f012', 'a020']

const sampleAddresses = [
  { addressId: 1, label: '집', recipient: '김샘플', phone: '010-0000-0000', postalCode: '00000', address: '서울시 ○○구 ○○로 00', detailAddress: '101동 1001호', isDefault: true },
  { addressId: 2, label: '회사', recipient: '김샘플', phone: '010-0000-0000', postalCode: '00000', address: '서울시 ○○구 ○○대로 00', detailAddress: '7층', isDefault: false },
]
// 서버와 같은 순서와 규칙: 기본 먼저, 그다음 최근 등록 순. 첫 배송지는 기본이 되고, 기본을 지우면 가장 최근 것이 기본이 된다
export const sampleAddressList = () => sampleAddresses.map((a) => ({ ...a })).sort((a, b) => b.isDefault - a.isDefault || b.addressId - a.addressId)
export function setDefaultSampleAddress(addressId) {
  sampleAddresses.forEach((a) => { a.isDefault = a.addressId === addressId })
}
export function saveSampleAddress(address) {
  const addressId = address.addressId ?? Math.max(0, ...sampleAddresses.map((a) => a.addressId)) + 1
  const found = sampleAddresses.find((a) => a.addressId === addressId)
  if (found) Object.assign(found, address)
  else sampleAddresses.push({ ...address, addressId, isDefault: false })
  if (address.isDefault || sampleAddresses.length === 1) setDefaultSampleAddress(addressId)
}
export function deleteSampleAddress(addressId) {
  sampleAddresses.splice(sampleAddresses.findIndex((a) => a.addressId === addressId), 1)
  const [first] = sampleAddressList()
  if (first) setDefaultSampleAddress(first.addressId)
}

// 회원 취소 사유 (F-ORD-07, 화면 상수). 기타는 직접 입력한다. 관리자 사유는 따로 둔다.
export const memberCancelReasons = [
  { code: 'CHANGE_OF_MIND', label: '단순 변심' },
  { code: 'ORDER_MISTAKE', label: '주문 실수 (옵션·수량을 잘못 골랐어요)' },
  { code: 'REORDER', label: '다른 상품으로 다시 주문할게요' },
  { code: 'OTHER', label: '기타 (직접 입력)' },
]
// 관리자 취소 사유 (관리자 화면에서 고르고, 회원은 주문 상세에서 본다)
export const adminCancelReasons = [
  { code: 'OUT_OF_STOCK', label: '재고 부족' },
  { code: 'PRODUCT_ERROR', label: '상품 정보 오류 (가격·옵션 표기 등)' },
  { code: 'CUSTOMER_REQUEST', label: '고객 요청 (고객센터 접수)' },
  { code: 'OTHER', label: '기타 (직접 입력)' },
]
export const cancelReasonLabel = (code) => memberCancelReasons.find((r) => r.code === code)?.label ?? code

// 작성한 리뷰 (주문 상품 ID → 리뷰). F-REV-02~04, 주문 상품마다 한 건.
const tableItem = sampleOrders.find((o) => o.orderId === 1021).items[0]
export const sampleReviews = {
  [tableItem.orderItemId]: {
    reviewId: 301, rating: 5, images: [],
    content: '원목 결이 사진보다 더 예뻐요. 둘이 쓰기 딱 좋은 크기이고 흔들림도 없습니다.',
  },
}

// 개발용 샘플 로그인일 때 서버 응답(orderApi) 대신 쓰는 주문 데이터
const toSample = (o) => ({
  ...o, sample: true, cancelable: o.status === 'ORDERED',
  items: o.items.map((i) => ({
    ...i, review: sampleReviews[i.orderItemId] ?? null, reviewable: o.status === 'DELIVERED' && !sampleReviews[i.orderItemId],
  })),
})
export const sampleOrder = ({ orderId }) => { const o = findSampleOrder(orderId); return o ? toSample(o) : null }
export function sampleReviewTarget({ orderId, orderItemId }) {
  const order = sampleOrder({ orderId })
  const item = order?.items.find((i) => String(i.orderItemId) === orderItemId)
  return item ? { order, item, review: item.review } : null
}
export function sampleOrderPage({ status, page = 1, size = 10 }) {
  const found = sampleOrders.filter((o) => !status || o.status === status)
  return { items: found.slice((page - 1) * size, page * size).map(toSample), totalPages: Math.ceil(found.length / size), total: found.length }
}
export const sampleOrderCounts = () =>
  Object.fromEntries(Object.keys(orderStatusLabel).map((s) => [s, sampleOrders.filter((o) => o.status === s).length]))

// API 연결 전, 화면에서 취소·리뷰 결과를 이어서 확인하기 위한 샘플 갱신 (새로고침하면 원래대로)
export function cancelSampleOrder(orderId, cancelReason, reasonDetail) {
  const target = findSampleOrder(orderId)
  Object.assign(target, {
    status: 'CANCELED', paymentStatus: '결제 취소',
    cancelReason: cancelReason === 'OTHER' ? `기타 · ${reasonDetail}` : cancelReasonLabel(cancelReason),
  })
}
export function saveSampleReview(orderItemId, review) {
  if (review) sampleReviews[orderItemId] = review
  else delete sampleReviews[orderItemId]
}

// 결제 수단 (F-ORD-03, 모의 결제. 금융정보를 받거나 외부 결제를 부르지 않는다)
export const paymentMethods = [
  { code: 'CARD', label: '신용카드' },
  { code: 'BANK_TRANSFER', label: '계좌이체' },
  { code: 'KAKAO_PAY', label: '카카오페이' },
  { code: 'NAVER_PAY', label: '네이버페이' },
]
// 배송 요청사항 (F-ORD-02): 생략, 보기 중 선택, 또는 직접 입력
export const deliveryRequests = ['문 앞에 놓아 주세요', '경비실에 맡겨 주세요', '택배함에 넣어 주세요', '배송 전에 연락 주세요']
export const formatAddress = (a) => [a.postalCode && `(${a.postalCode})`, a.address, a.detailAddress].filter(Boolean).join(' ')

// 모의 결제로 주문을 만든다 (API 연결 전). POST /api/orders 응답의 주문 번호를 돌려준다.
export function placeSampleOrder({ lines, shipping, paymentMethod, saveAddress, setDefault }) {
  const orderId = Math.max(...sampleOrders.map((o) => o.orderId)) + 1
  const items = lines.map((l) => item(l.product.id, l.quantity, l.option, l.extraPrice))
  const today = new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD
  const method = paymentMethods.find((m) => m.code === paymentMethod).label
  sampleOrders.unshift(order(orderId, today, 'ORDERED', items, {
    paymentMethod: `${method} (모의 결제)`,
    shipping: { recipient: shipping.recipient, phone: shipping.phone, address: formatAddress(shipping), request: shipping.request },
  }))
  if (saveAddress) {
    const { recipient, phone, postalCode, address, detailAddress } = shipping
    saveSampleAddress({ label: '새 배송지', recipient, phone, postalCode, address, detailAddress, isDefault: setDefault })
  }
  return orderId
}
