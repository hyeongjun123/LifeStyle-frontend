// 관리자 회원·주문·AI 데이터·AI 운영 설정·통계(M-02~M-05, M-07) 샘플. 화면에서 바꾼 값은 새로고침하면 원래대로.
// 회원·주문은 개발용 샘플 로그인에서만 쓴다. 나머지는 API가 붙으면 바꾼다: /api/admin/vectors/*, /api/admin/ai-policy, /api/admin/stats
import { adminProducts, orThrow } from './sampleAdmin.js'
import { adminCancelReasons, orderStatusFlow, orderStatusLabel, sampleOrders } from './sampleMyPage.js'
import { findSample } from './sampleProducts.js'

const now = () => new Date().toLocaleString('sv-SE').slice(0, 16) // YYYY-MM-DD HH:mm
const ADMIN = { actorId: 0, actorRole: 'ADMIN', actorName: '샘플 관리자' }

// ── 회원 (F-ADM-08·09) ──
export const memberStatusLabel = { ACTIVE: '활성', SUSPENDED: '정지', WITHDRAWN: '탈퇴' }
export const providerLabel = { KAKAO: '카카오', GOOGLE: '구글' }
const member = (memberId, nickname, name, email, provider, joinedAt, lastLoginAt, status = 'ACTIVE', extra = {}) => ({
  memberId, nickname, name, email, provider, joinedAt, lastLoginAt, status, role: 'USER',
  phone: `010-${String(1000 + memberId * 37).slice(-4)}-${String(2000 + memberId * 53).slice(-4)}`,
  birthDate: `199${memberId % 10}-0${(memberId % 9) + 1}-1${memberId % 9}`, marketingAgreed: memberId % 2 === 0,
  history: [], ...extra,
})
export const adminMembers = [
  member(1, '샘플 회원', '김샘플', 'sample@example.com', 'KAKAO', '2026-11-02', '2026-12-09 09:12'),
  member(2, '우드톤러버', '이도윤', 'doyun@example.com', 'GOOGLE', '2026-11-05', '2026-12-08 21:40'),
  member(3, '출근룩', '박서준', 'seojun@example.com', 'KAKAO', '2026-11-09', '2026-12-09 08:03'),
  member(4, '미니멀하우스', '최민호', 'minho@example.com', 'KAKAO', '2026-11-12', '2026-12-01 13:27'),
  member(5, '주말캠퍼', '정하준', 'hajun@example.com', 'GOOGLE', '2026-11-18', '2026-11-30 18:55', 'SUSPENDED', {
    history: [{ at: '2026-12-02 10:15', from: 'ACTIVE', to: 'SUSPENDED', reason: '같은 상품 주문·취소를 반복해 재고를 묶어 둠', actor: '샘플 관리자' }],
  }),
  member(6, '탈퇴회원6', '(탈퇴)', '-', 'KAKAO', '2026-11-20', '2026-11-25 11:02', 'WITHDRAWN', { name: '(삭제됨)', phone: '-', birthDate: '-' }),
  member(7, '원룸살이', '강지호', 'jiho@example.com', 'GOOGLE', '2026-12-03', '2026-12-09 07:48'),
  member(8, '니트장인', '윤시우', 'siwoo@example.com', 'KAKAO', '2026-12-07', '2026-12-08 22:31'),
]
const findMember = (id) => adminMembers.find((m) => String(m.memberId) === String(id))

// 활성 ↔ 정지만 바꾼다. 정지는 사유 필수, 기존 세션도 끊는다. 탈퇴 회원·관리자 본인은 안 된다.
function setMemberStatus(memberId, status, reason) {
  const m = findMember(memberId)
  if (m.status === 'WITHDRAWN') return { error: '탈퇴한 회원은 상태를 바꿀 수 없어요.' }
  if (m.role === 'ADMIN') return { error: '관리자 계정은 정지할 수 없어요.' }
  if (status === 'SUSPENDED' && !reason.trim()) return { error: '정지 사유를 입력해 주세요.' }
  if (m.status === status) return { error: '이미 그 상태예요.' }
  m.history.unshift({ at: now(), from: m.status, to: status, reason: reason.trim() || '정지 해제', actor: ADMIN.actorName })
  m.status = status
  return {}
}

// ── 주문 (F-ADM-10~12, F-ORD-06·07) ──
let nextItemId = 9000
const line = (id, quantity, option) => { const p = findSample(id); return { orderItemId: nextItemId++, product: p, quantity, option, unitPrice: p.price } }
const otherOrder = (orderId, memberId, orderedAt, status, items) => {
  const m = findMember(memberId)
  return {
    orderId, memberId, orderedAt, status, items,
    totalAmount: items.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
    paymentMethod: '신용카드 (모의 결제)', paymentStatus: status === 'CANCELED' ? '결제 취소' : '결제 완료',
    shipping: { recipient: m.name, phone: m.phone, address: '서울시 ○○구 ○○로 00', request: '' },
  }
}
const others = [
  otherOrder(1041, 2, '2026-12-08', 'PREPARING', [line('f019', 1, '세이지')]),
  otherOrder(1040, 3, '2026-12-08', 'ORDERED', [line('a009', 2, '그린 / M'), line('a023', 1, '브라운 / M')]),
  otherOrder(1039, 7, '2026-12-07', 'ORDERED', [line('f023', 1, '월넛')]),
  otherOrder(1036, 4, '2026-12-04', 'SHIPPING', [line('f012', 1, '샌드')]),
  otherOrder(1033, 8, '2026-12-02', 'DELIVERED', [line('a031', 1, '블랙 / 32')]),
  otherOrder(1030, 5, '2026-11-29', 'CANCELED', [line('f013', 1, '블랙')]),
  otherOrder(1026, 2, '2026-11-24', 'DELIVERED', [line('f013', 2, '블랙')]),
]
// 주문 상태 이력: 처음 이전 상태는 비어 있다. 지금 상태까지 순서대로 채워 둔다.
function seedHistory(o) {
  if (o.history) {
    // 회원 화면에서 취소한 경우처럼 이력보다 상태가 앞서 있으면 이어 붙인다
    if (o.history[0].to !== o.status) o.history.unshift({ at: now(), from: o.history[0].to, to: o.status, actor: '회원', reason: o.cancelReason ?? '' })
    return o
  }
  const h = [{ at: `${o.orderedAt} 10:00`, from: null, to: 'ORDERED', actor: '회원', reason: '' }]
  const upto = o.status === 'CANCELED' ? 0 : orderStatusFlow.indexOf(o.status)
  for (let i = 1; i <= upto; i += 1) h.push({ at: `${o.orderedAt} ${10 + i}:00`, from: orderStatusFlow[i - 1], to: orderStatusFlow[i], actor: ADMIN.actorName, reason: '' })
  if (o.status === 'CANCELED') h.push({ at: `${o.orderedAt} 15:00`, from: 'ORDERED', to: 'CANCELED', actor: o.memberId === 1 ? '회원' : ADMIN.actorName, reason: o.cancelReason ?? '고객 요청 (고객센터 접수)' })
  o.history = h.reverse() // 최신이 위
  return o
}
// 회원 화면의 주문(샘플 회원)과 다른 회원 주문을 합쳐 최신순으로
function adminOrders() {
  sampleOrders.forEach((o) => { o.memberId = 1 })
  return [...sampleOrders, ...others].map(seedHistory).sort((a, b) => b.orderId - a.orderId)
}
const findAdminOrder = (id) => adminOrders().find((o) => String(o.orderId) === String(id))
const nextStatus = (status) => orderStatusFlow[orderStatusFlow.indexOf(status) + 1] ?? null

// 주문 완료 → 배송 준비 → 배송 중 → 배송 완료 순서로만 (건너뛰기·되돌리기·취소 후 변경 불가)
function advanceOrder(orderId) {
  const o = findAdminOrder(orderId)
  const to = nextStatus(o.status)
  if (o.status === 'CANCELED' || !to) return { error: '더 바꿀 수 있는 상태가 없어요.' }
  o.history.unshift({ at: now(), from: o.status, to, actor: ADMIN.actorName, reason: '' })
  o.status = to
  return {}
}
// 배송 중이 되기 전(주문 완료·배송 준비)만 취소. 결제 취소·재고 복구는 서버가 한 번에 처리한다.
function adminCancelOrder(orderId, code, detail) {
  const o = findAdminOrder(orderId)
  if (!['ORDERED', 'PREPARING'].includes(o.status)) return { error: '배송이 시작됐거나 이미 취소된 주문은 취소할 수 없어요.' }
  if (!code) return { error: '취소 사유를 골라 주세요.' }
  if (code === 'OTHER' && !detail.trim()) return { error: '기타 사유를 입력해 주세요.' }
  const reason = code === 'OTHER' ? `기타 · ${detail.trim()}` : adminCancelReasons.find((r) => r.code === code).label
  o.history.unshift({ at: now(), from: o.status, to: 'CANCELED', actor: ADMIN.actorName, reason })
  Object.assign(o, { status: 'CANCELED', paymentStatus: '결제 취소', cancelReason: `관리자 취소 · ${reason}` })
  return {}
}

// ── 회원·주문 화면이 쓰는 모양 (adminMemberApi · adminOrderApi와 같다) ──
const toPage = (found, page = 1, size = 20) =>
  ({ items: found.slice((page - 1) * size, page * size), totalPages: Math.ceil(found.length / size), total: found.length })
const countBy = (labels, search) => Object.fromEntries(Object.keys(labels).map((status) => [status, search(status).total]))
const matches = (keyword, values) => !keyword || values.some((v) => String(v).toLowerCase().includes(keyword.toLowerCase()))

export const sampleAdminMembers = ({ status, keyword, page, size }) => toPage(adminMembers.filter((m) =>
  (!status || m.status === status) && matches(keyword, [m.memberId, m.email, m.name, m.nickname])), page, size)
export const sampleAdminMemberCounts = (query) => countBy(memberStatusLabel, (status) => sampleAdminMembers({ ...query, status }))
export function sampleAdminMember({ memberId }) {
  const m = findMember(memberId)
  return m ? { ...m, statusChangeable: m.status !== 'WITHDRAWN', suspendedReason: m.status === 'SUSPENDED' ? m.history[0].reason : null } : null
}
const toAdminOrder = (o) => ({
  ...o, orderer: findMember(o.memberId), cancelable: ['ORDERED', 'PREPARING'].includes(o.status), next: o.status === 'CANCELED' ? null : nextStatus(o.status),
})
export const sampleAdminOrders = ({ status, from, to, keyword, memberId, page, size }) => toPage(adminOrders().map(toAdminOrder).filter((o) =>
  (!status || o.status === status) && (!from || o.orderedAt >= from) && (!to || o.orderedAt <= to) && (!memberId || String(o.memberId) === String(memberId))
  && matches(keyword, [o.orderId, o.orderer.nickname, o.orderer.name, o.orderer.email])), page, size)
export const sampleAdminOrderCounts = (query) => countBy(orderStatusLabel, (status) => sampleAdminOrders({ ...query, status }))
export const sampleAdminOrder = ({ orderId }) => { const o = findAdminOrder(orderId); return o ? toAdminOrder(o) : null }
export const sampleAdminApi = {
  setMemberStatus: orThrow(setMemberStatus), advanceOrder: orThrow(advanceOrder), adminCancelOrder: orThrow(adminCancelOrder),
}

// ── AI 데이터: 상품 벡터 동기화 (F-DAT-05·07·08) ──
export const syncStatusLabel = { PENDING: '대기', PROCESSING: '처리 중', DONE: '완료', FAILED: '실패' }
export const jobTypeLabel = { CREATE: '생성', UPDATE: '수정', DELETE: '삭제' }
const MAX_AUTO_RETRY = 3
let nextJobId = 501
const job = (productId, jobType, status, retryCount = 0, error = '', updatedAt = '2026-12-08 14:20') =>
  ({ vectorSyncId: nextJobId++, productId, jobType, status, retryCount, error, updatedAt })
// 가장 최근에 등록한 4개는 아직 벡터가 없는 상품(일괄 임베딩 대상)으로 남긴다
const embeddingSeed = () => adminProducts
  .filter((p) => p.saleStatus === 'ON_SALE' || p.saleStatus === 'SOLD_OUT')
  .map((p) => p.productId)
  .filter((id) => !['a007', 'a030', 'f001'].includes(id))
  .slice(4)
export const syncJobs = [
  // 더미 상품 대부분은 벡터가 있고, 일부는 없거나(일괄 임베딩 대상) 실패·대기 중인 상태로 둔다
  ...embeddingSeed().map((id) => job(id, 'CREATE', 'DONE')),
  job('a007', 'UPDATE', 'DONE'),
  job('a030', 'CREATE', 'FAILED', 3, '임베딩 API 시간 초과 (30초)', '2026-12-08 15:05'),
  job('f001', 'UPDATE', 'PENDING', 1, '임베딩 API 429 (요청 한도)', '2026-12-09 09:40'),
]
// 상품별 최신 벡터 상태: 마지막 작업이 완료면 최신, 작업이 없으면 미생성
export function vectorState(productId) {
  const last = syncJobs.filter((j) => j.productId === productId).sort((a, b) => b.vectorSyncId - a.vectorSyncId)[0]
  return last ? last.status : 'NONE'
}
export const embeddingTargets = () => adminProducts.filter((p) => p.saleStatus === 'ON_SALE' || p.saleStatus === 'SOLD_OUT')
export const productName = (id) => adminProducts.find((p) => p.productId === id)?.name ?? id

// 일괄 임베딩: 최신 벡터가 없는 상품만 처리하고 완료된 상품은 건너뛴다 (다시 실행해도 중복 없음)
export function runBulkEmbedding() {
  const targets = embeddingTargets()
  let success = 0
  let skipped = 0
  targets.forEach((p) => {
    const state = vectorState(p.productId)
    if (state === 'DONE') { skipped += 1; return }
    // 끝나지 않은 작업이 있으면 그 작업을 마무리하고, 없으면 새로 만든다 (중복 생성 없음)
    const open = syncJobs.find((j) => j.productId === p.productId && j.status !== 'DONE')
    if (open) Object.assign(open, { status: 'DONE', error: '', updatedAt: now() })
    else syncJobs.push(job(p.productId, 'CREATE', 'DONE', 0, '', now()))
    success += 1
  })
  return { success, failed: 0, skipped, total: targets.length }
}
// 수동 재처리: 자동 재시도(1·5·15분) 3회를 넘긴 실패 작업만. 최신 원본 기준으로 다시 만든다.
export function retryJob(vectorSyncId) {
  const j = syncJobs.find((x) => x.vectorSyncId === vectorSyncId)
  if (j.status !== 'FAILED' || j.retryCount < MAX_AUTO_RETRY) return { error: '자동 재시도가 끝난 실패 작업만 다시 처리할 수 있어요.' }
  Object.assign(j, { status: 'DONE', error: '', updatedAt: now(), retryCount: j.retryCount + 1 })
  return {}
}
export const canRetry = (j) => j.status === 'FAILED' && j.retryCount >= MAX_AUTO_RETRY

// ── AI 운영 설정 (F-ADM-16) ──
export const aiPolicy = [
  { code: 'SEARCH_DAILY_LIMIT', group: '회원 하루 이용 한도', label: 'AI 검색', value: 20, unit: '회', min: 0, max: 200, step: 1 },
  { code: 'FITTING_DAILY_LIMIT', group: '회원 하루 이용 한도', label: '가상 피팅', value: 5, unit: '회', min: 0, max: 50, step: 1 },
  { code: 'PLACEMENT_DAILY_LIMIT', group: '회원 하루 이용 한도', label: '가구 배치 (추가 기능)', value: 20, unit: '회', min: 0, max: 200, step: 1 },
  { code: 'DAILY_BUDGET', group: '서비스 예산', label: '하루 예산', value: 30000, unit: '원', min: 0, max: 10000000, step: 1000 },
  { code: 'MONTHLY_BUDGET', group: '서비스 예산', label: '월 예산', value: 500000, unit: '원', min: 0, max: 100000000, step: 10000 },
  { code: 'TOP_K', group: '검색 기준', label: '의미 검색 후보 수 (Top K)', value: 50, unit: '개', min: 1, max: 200, step: 1 },
  { code: 'SIMILARITY_MIN', group: '검색 기준', label: '유사도 하한', value: 0.6, unit: '', min: 0, max: 1, step: 0.05 },
  { code: 'LLM_CANDIDATES', group: '검색 기준', label: 'LLM에 넘길 후보 수', value: 20, unit: '개', min: 1, max: 50, step: 1 },
]
export const aiPolicyMeta = { updatedAt: '2026-12-01 10:00', updatedBy: '샘플 관리자' }
// 환경 설정 값 (화면에서 바꾸지 않는다)
export const aiEnvSettings = [
  ['임베딩 모델', 'text-embedding-3-small'], ['추천 LLM', '서버 환경 설정 값'], ['가상 체험 처리 제한', '120초'],
  ['모델 오류 재시도', '1회'], ['동기화 자동 재시도', '1분 · 5분 · 15분 뒤 최대 3회'],
]
export const aiSpend = { today: 18400, month: 312700 } // 원, 모의 집계
export function saveAiPolicy(values) {
  const errors = {}
  aiPolicy.forEach((p) => {
    const raw = values[p.code]
    const n = Number(raw)
    if (raw === '' || Number.isNaN(n)) errors[p.code] = '숫자를 입력해 주세요.'
    else if (n < p.min || n > p.max) errors[p.code] = `${p.min.toLocaleString('ko-KR')}~${p.max.toLocaleString('ko-KR')} 사이로 입력해 주세요.`
    else if (p.step >= 1 && !Number.isInteger(n)) errors[p.code] = '정수로 입력해 주세요.'
  })
  if (!errors.DAILY_BUDGET && !errors.MONTHLY_BUDGET && Number(values.DAILY_BUDGET) > Number(values.MONTHLY_BUDGET)) errors.DAILY_BUDGET = '하루 예산이 월 예산보다 클 수 없어요.'
  if (!errors.TOP_K && !errors.LLM_CANDIDATES && Number(values.LLM_CANDIDATES) > Number(values.TOP_K)) errors.LLM_CANDIDATES = 'LLM 후보 수는 Top K보다 클 수 없어요.'
  if (Object.keys(errors).length) return { errors }
  aiPolicy.forEach((p) => { p.value = Number(values[p.code]) })
  Object.assign(aiPolicyMeta, { updatedAt: now(), updatedBy: ADMIN.actorName })
  return {}
}
