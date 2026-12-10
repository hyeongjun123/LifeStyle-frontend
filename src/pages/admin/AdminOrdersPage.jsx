import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MyHead } from '../../components/common/MyHead.jsx'
import { OrderStatus } from '../../components/order/OrderRow.jsx'
import { adminOrders, findMember } from '../../data/sampleAdminOps.js'
import { orderStatusLabel } from '../../data/sampleMyPage.js'
import { formatDate, won } from '../../utils/format.js'

// M-03 주문 관리 목록 (F-ADM-10). 상태·기간·주문자로 찾는다. 금액은 모의 결제 금액이다.
// API: GET /api/admin/orders?status&from&to&keyword&page
const statuses = ['ORDERED', 'PREPARING', 'SHIPPING', 'DELIVERED', 'CANCELED']

export default function AdminOrdersPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const keyword = params.get('keyword') ?? ''
  const [draft, setDraft] = useState({ from, to, keyword })
  const [error, setError] = useState('')
  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next, { replace: true })
  }
  const handleSearch = (e) => {
    e.preventDefault()
    if (draft.from && draft.to && draft.from > draft.to) { setError('시작일이 종료일보다 늦어요.'); return }
    setError('')
    update({ from: draft.from, to: draft.to, keyword: draft.keyword.trim() })
  }
  const all = adminOrders()
  const q = keyword.trim().toLowerCase()
  const items = all.filter((o) => {
    const m = findMember(o.memberId)
    return (!status || o.status === status) && (!from || o.orderedAt >= from) && (!to || o.orderedAt <= to) &&
      (!q || String(o.orderId).includes(q) || [m.nickname, m.name, m.email].some((v) => v.toLowerCase().includes(q)))
  })

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="Orders" title="주문 관리" desc="주문을 찾아 배송 단계를 넘기거나, 배송 전 주문을 취소해요. 결제는 모두 모의 결제예요." />
      <div className="chip-row" role="group" aria-label="주문 상태">
        <button type="button" className="chip" aria-pressed={!status} onClick={() => update({ status: '' })}>전체 <span className="chip-count">{all.length}</span></button>
        {statuses.map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => update({ status: s })}>
            {orderStatusLabel[s]} <span className="chip-count">{all.filter((o) => o.status === s).length}</span>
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

      {items.length === 0 ? (
        <div className="empty"><h2>조건에 맞는 주문이 없어요</h2><p className="muted">상태나 기간을 바꿔 보세요.</p></div>
      ) : (
        <table className="admin-table">
          <thead><tr><th scope="col">주문번호</th><th scope="col">주문일</th><th scope="col">주문자</th><th scope="col">상품</th><th scope="col">결제 금액</th><th scope="col">상태</th></tr></thead>
          <tbody>
            {items.map((o) => {
              const m = findMember(o.memberId)
              return (
                <tr key={o.orderId}>
                  <td><Link className="admin-product-name" to={`/admin/orders/${o.orderId}`}>{o.orderId}</Link></td>
                  <td>{formatDate(o.orderedAt)}</td>
                  <td>{m.nickname}<span className="muted"> · {m.name}</span></td>
                  <td>{o.items[0].product.name}{o.items.length > 1 && <span className="muted"> 외 {o.items.length - 1}건</span>}</td>
                  <td>{won(o.totalAmount)}</td>
                  <td><OrderStatus status={o.status} /></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
