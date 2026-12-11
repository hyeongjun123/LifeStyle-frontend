import { orderStatusLabel } from '../data/sampleMyPage.js'
import { toMinute, toPerson } from './adminMemberApi.js'
import { api } from './client.js'
import { cancelReasonText, toDetail, toOrder } from './orderApi.js'

/**
 * F-ADM-10 전체 회원의 주문 (최신순). from·to는 주문일(종료일 포함), keyword는 주문번호 또는 주문자 닉네임·이름·이메일 일부,
 * memberId는 한 회원의 주문만 볼 때
 */
export async function fetchAdminOrders({ status, from, to, keyword, memberId, page = 1, size = 20 }, options) {
  const p = await api.get('/admin/orders', { ...options, params: { status, from, to, keyword, memberId, page, size } })
  return { items: p.items.map((o) => ({ ...toOrder(o), orderer: toPerson(o.orderer) })), totalPages: p.totalPages, total: p.totalElements }
}

/** 지금 검색 조건에서 상태별 주문 수. 개수만 주는 API가 없어서 상태마다 1건씩 조회해 전체 개수를 읽는다 */
export async function fetchAdminOrderCounts({ from, to, keyword }, options) {
  const statuses = Object.keys(orderStatusLabel)
  const pages = await Promise.all(statuses.map((status) => fetchAdminOrders({ status, from, to, keyword, size: 1 }, options)))
  return Object.fromEntries(statuses.map((status, i) => [status, pages[i].total]))
}

/** F-ADM-10 주문 상세와 상태 이력(최신순). next는 다음 배송 단계(없으면 null) */
export async function fetchAdminOrder({ orderId }, options) {
  const path = `/admin/orders/${encodeURIComponent(orderId)}`
  const [o, history] = await Promise.all([api.get(path, options), api.get(`${path}/history`, options)])
  return {
    ...toDetail(o), next: o.nextStatus, orderer: toPerson(o.orderer),
    history: history.map((h) => ({
      at: toMinute(h.changedAt), from: h.beforeStatus, to: h.afterStatus,
      actor: h.actorRole === 'ADMIN' ? h.actorNickname ?? '관리자' : '회원',
      reason: h.cancelReason && cancelReasonText(h.actorRole, h.cancelReason, h.reasonDetail),
    })),
  }
}

/** F-ADM-11 배송 상태를 바로 다음 단계로. 그사이 상태가 바뀌었으면 409 */
export const advanceOrder = (orderId, orderStatus) => api.patch(`/admin/orders/${orderId}/status`, { orderStatus })

/** F-ADM-12 관리자 취소 (주문 완료·배송 준비만, 아니면 409). 재고 복구와 결제 취소는 서버가 함께 한다 */
export const adminCancelOrder = (orderId, cancelReason, reasonDetail) =>
  api.post(`/admin/orders/${orderId}/cancel`, { cancelReason, reasonDetail: reasonDetail || null })
