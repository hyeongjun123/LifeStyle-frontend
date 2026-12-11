import { memberStatusLabel } from '../data/sampleAdminOps.js'
import { api } from './client.js'

/** 2026-12-11T10:20:30 → 2026-12-11 10:20 */
export const toMinute = (at) => at.slice(0, 16).replace('T', ' ')

/** 회원 한 명의 이름표. 탈퇴한 회원은 개인정보가 지워져 이름·이메일이 null이다 */
export const toPerson = (m) => ({
  memberId: m.memberId, name: m.name, email: m.email,
  nickname: m.nickname ?? ((m.status ?? m.memberStatus) === 'WITHDRAWN' ? '탈퇴한 회원' : '닉네임 없음'),
})
const toMember = (m) => ({
  ...toPerson(m), provider: m.provider, role: m.role, status: m.status,
  joinedAt: m.joinedAt.slice(0, 10), lastLoginAt: m.lastLoginAt && toMinute(m.lastLoginAt),
})

/** F-ADM-08 회원 목록 (최근 가입 순). keyword는 회원 번호 또는 이메일·이름·닉네임 일부 */
export async function fetchAdminMembers({ status, keyword, page = 1, size = 20 }, options) {
  const p = await api.get('/admin/members', { ...options, params: { status, keyword, page, size } })
  return { items: p.items.map(toMember), totalPages: p.totalPages, total: p.totalElements }
}

/** 상태별 회원 수. 개수만 주는 API가 없어서 상태마다 1건씩 조회해 전체 개수를 읽는다 */
export async function fetchAdminMemberCounts({ keyword }, options) {
  const statuses = Object.keys(memberStatusLabel)
  const pages = await Promise.all(statuses.map((status) => fetchAdminMembers({ status, keyword, size: 1 }, options)))
  return Object.fromEntries(statuses.map((status, i) => [status, pages[i].total]))
}

/** F-ADM-08 회원 상세와 상태 변경 이력(최신순) */
export async function fetchAdminMember({ memberId }, options) {
  const path = `/admin/members/${encodeURIComponent(memberId)}`
  const [m, history] = await Promise.all([api.get(path, options), api.get(`${path}/status-history`, options)])
  return {
    ...toMember(m), phone: m.phone, birthDate: m.birthDate, marketingAgreed: m.marketingAgreed,
    suspendedReason: m.suspendedReason, statusChangeable: m.statusChangeable,
    history: history.map((h) => ({ at: toMinute(h.changedAt), from: h.beforeStatus, to: h.afterStatus, reason: h.reason, actor: h.adminNickname ?? '관리자' })),
  }
}

/** F-ADM-09 정지(사유 필수)·해제. 탈퇴 회원·관리자·이미 같은 상태면 409 */
export const setMemberStatus = (memberId, status, reason) =>
  api.patch(`/admin/members/${memberId}/status`, { status, reason: reason || null })
