import { afterEach, expect, it, vi } from 'vitest'
import { fetchAdminMember, setMemberStatus } from './adminMemberApi.js'
import { adminCancelOrder, advanceOrder, fetchAdminOrder, fetchAdminOrderCounts, fetchAdminOrders } from './adminOrderApi.js'

afterEach(() => vi.unstubAllGlobals())
let sent
// 주소별 응답이 byUrl에 없으면 body를 준다
function mockServer(body, byUrl = {}) {
  sent = []
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method, body: data }) => {
    sent.push([method, url, data && JSON.parse(data)])
    return new Response(JSON.stringify(byUrl[url] ?? body), { headers: { 'Content-Type': 'application/json' } })
  })
}

const gone = { memberId: 13, nickname: null, name: null, email: null }
const order = {
  orderId: 9, createdAt: '2026-12-11T10:20:30', orderStatus: 'CANCELED', totalAmount: 1000, nextStatus: null, cancelable: false,
  orderer: { ...gone, memberStatus: 'WITHDRAWN' }, items: [{ orderItemId: 1, productId: 2, productName: '의자', optionName: '월넛', unitPrice: 1000, quantity: 1 }],
  shipping: { recipientName: '김', address: '테헤란로 1' }, payment: { paymentMethod: 'CARD', paymentStatus: 'CANCELED' },
  cancel: { canceledBy: 'ADMIN', cancelReason: 'OUT_OF_STOCK', reasonDetail: null },
}

it('주문 목록은 입력한 조건만 보내고, 탈퇴한 주문자는 이름 대신 표시한다', async () => {
  mockServer({ items: [order], totalPages: 2, totalElements: 21 })
  const page = await fetchAdminOrders({ status: '', from: '2026-12-01', to: '', keyword: '김', page: 2 })
  expect(sent[0][1]).toBe(`/api/admin/orders?from=2026-12-01&keyword=${encodeURIComponent('김')}&page=2&size=20`)
  expect(page).toMatchObject({ total: 21, totalPages: 2, items: [{ orderId: 9, orderedAt: '2026-12-11', orderer: { nickname: '탈퇴한 회원', name: null } }] })
  expect(await fetchAdminOrderCounts({ keyword: '김' })).toEqual({ ORDERED: 21, PREPARING: 21, SHIPPING: 21, DELIVERED: 21, CANCELED: 21 })
})

it('주문 상세에 이력을 함께 담고, 사유는 처리한 사람에 맞는 글자로 바꾼다', async () => {
  mockServer(order, { '/api/admin/orders/9/history': [
    { beforeStatus: 'ORDERED', afterStatus: 'CANCELED', actorRole: 'ADMIN', actorNickname: '관리자1', cancelReason: 'OUT_OF_STOCK', reasonDetail: null, changedAt: '2026-12-11T11:00:00' },
    { beforeStatus: null, afterStatus: 'ORDERED', actorRole: 'USER', actorNickname: null, cancelReason: null, reasonDetail: null, changedAt: '2026-12-11T10:20:30' },
  ] })
  expect(await fetchAdminOrder({ orderId: '9' })).toMatchObject({
    next: null, cancelReason: '관리자 취소 · 재고 부족',
    history: [{ at: '2026-12-11 11:00', actor: '관리자1', reason: '재고 부족' }, { at: '2026-12-11 10:20', from: null, actor: '회원', reason: null }],
  })
})

it('회원 상세는 로그인한 적이 없어도 읽는다', async () => {
  mockServer({ ...gone, status: 'ACTIVE', role: 'USER', provider: null, joinedAt: '2026-12-01T09:00:00', lastLoginAt: null, statusChangeable: true },
    { '/api/admin/members/13/status-history': [{ beforeStatus: 'SUSPENDED', afterStatus: 'ACTIVE', reason: null, adminNickname: null, changedAt: '2026-12-02T09:00:00' }] })
  expect(await fetchAdminMember({ memberId: '13' })).toMatchObject({ nickname: '닉네임 없음', joinedAt: '2026-12-01', lastLoginAt: null, history: [{ actor: '관리자', reason: null }] })
})

it('상태 변경과 취소는 서버가 받는 모양으로 보낸다', async () => {
  mockServer({})
  await advanceOrder(9, 'PREPARING')
  await adminCancelOrder(9, 'OTHER', '중복 주문')
  await setMemberStatus(3, 'SUSPENDED', '반복 취소')
  await setMemberStatus(3, 'ACTIVE', '')
  expect(sent).toEqual([
    ['PATCH', '/api/admin/orders/9/status', { orderStatus: 'PREPARING' }],
    ['POST', '/api/admin/orders/9/cancel', { cancelReason: 'OTHER', reasonDetail: '중복 주문' }],
    ['PATCH', '/api/admin/members/3/status', { status: 'SUSPENDED', reason: '반복 취소' }],
    ['PATCH', '/api/admin/members/3/status', { status: 'ACTIVE', reason: null }],
  ])
})
