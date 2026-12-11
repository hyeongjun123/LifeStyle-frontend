import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchAdminOrderCounts, fetchAdminOrders } from '../../api/adminOrderApi.js'
import { Empty } from '../../components/common/Empty.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { Pager } from '../../components/common/Pager.jsx'
import { OrderStatus } from '../../components/order/OrderRow.jsx'
import { sampleAdminOrderCounts, sampleAdminOrders } from '../../data/sampleAdminOps.js'
import { orderStatusLabel } from '../../data/sampleMyPage.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { formatDate, won } from '../../utils/format.js'
import { pageOf } from '../../utils/pageOf.js'

// M-03 주문 관리 목록 (F-ADM-10). 상태·기간·주문자로 찾는다. 금액은 모의 결제 금액이다.
// API: GET /api/admin/orders?status&from&to&keyword&page
const statuses = Object.keys(orderStatusLabel)

export default function AdminOrdersPage() {
  const [params, setParams] = useSearchParams()
  const status = statuses.includes(params.get('status')) ? params.get('status') : ''
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const keyword = params.get('keyword') ?? ''
  const page = pageOf(params)
  const orders = useMemberRequest({ status, from, to, keyword, page }, fetchAdminOrders, sampleAdminOrders)
  const counts = useMemberRequest({ from, to, keyword }, fetchAdminOrderCounts, sampleAdminOrderCounts).data // 지금 검색 조건에서 상태별 개수
  const [draft, setDraft] = useState({ from, to, keyword })
  const [error, setError] = useState('')
  const update = (changes) => {
    const next = new URLSearchParams(params)
    next.delete('page') // 조건이 바뀌면 1페이지부터
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next, { replace: true })
  }
  const handleSearch = (e) => {
    e.preventDefault()
    if (draft.from && draft.to && draft.from > draft.to) { setError('시작일이 종료일보다 늦어요.'); return }
    setError('')
    update({ from: draft.from, to: draft.to, keyword: draft.keyword.trim() })
  }
  const pageLink = (n) => { const next = new URLSearchParams(params); next.set('page', n); return { search: `?${next}` } }

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="Orders" title="주문 관리" desc="주문을 찾아 배송 단계를 넘기거나, 배송 전 주문을 취소해요. 결제는 모두 모의 결제예요." />
      <div className="chip-row" role="group" aria-label="주문 상태">
        <button type="button" className="chip" aria-pressed={!status} onClick={() => update({ status: '' })}>전체 {counts && <span className="chip-count">{Object.values(counts).reduce((sum, n) => sum + n, 0)}</span>}</button>
        {statuses.map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => update({ status: s })}>
            {orderStatusLabel[s]} {counts && <span className="chip-count">{counts[s]}</span>}
          </button>
        ))}
      </div>
      <form className="admin-search admin-order-search" role="search" onSubmit={handleSearch} noValidate>
        <label>주문일 <input type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} aria-label="시작일" /></label>
        <span aria-hidden="true">~</span>
        <input type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} aria-label="종료일" />
        <input type="search" value={draft.keyword} onChange={(e) => setDraft({ ...draft, keyword: e.target.value })} placeholder="주문번호·주문자" aria-label="주문번호 또는 주문자" />
        <button type="submit" className="btn secondary">검색</button>
        {(from || to || keyword) && <button type="button" className="link" onClick={() => { setDraft({ from: '', to: '', keyword: '' }); update({ from: '', to: '', keyword: '' }) }}>조건 지우기</button>}
      </form>
      {error && <p className="field-error" role="alert">{error}</p>}

      {!orders.data ? (
        <LoadState request={orders} loading="주문을 불러오는 중이에요…" title="주문을 불러오지 못했어요" desc={orders.error?.status === 400 ? '검색 조건을 확인해 주세요.' : undefined} />
      ) : orders.data.items.length === 0 ? (
        <Empty title="조건에 맞는 주문이 없어요" desc="상태나 기간을 바꿔 보세요." />
      ) : (
        <div aria-busy={orders.loading}>
          <table className="admin-table">
            <thead><tr><th scope="col">주문번호</th><th scope="col">주문일</th><th scope="col">주문자</th><th scope="col">상품</th><th scope="col">결제 금액</th><th scope="col">상태</th></tr></thead>
            <tbody>
              {orders.data.items.map((o) => (
                <tr key={o.orderId}>
                  <td><Link className="admin-product-name" to={`/admin/orders/${o.orderId}`}>{o.orderId}</Link></td>
                  <td>{formatDate(o.orderedAt)}</td>
                  <td>{o.orderer.nickname}{o.orderer.name && <span className="muted"> · {o.orderer.name}</span>}</td>
                  <td>{o.items[0].product.name}{o.items.length > 1 && <span className="muted"> 외 {o.items.length - 1}건</span>}</td>
                  <td>{won(o.totalAmount)}</td>
                  <td><OrderStatus status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={page} totalPages={orders.data.totalPages} label="주문 목록 페이지" linkTo={pageLink} />
        </div>
      )}
    </div>
  )
}
