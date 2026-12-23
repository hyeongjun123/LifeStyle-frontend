import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { adminCancelOrder, advanceOrder, fetchAdminOrder } from '../../api/adminOrderApi.js'
import { useCart } from '../../cart/cartStore.js'
import { ActionNotice } from '../../components/admin/ActionNotice.jsx'
import { Empty } from '../../components/common/Empty.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { OrderStatus } from '../../components/order/OrderRow.jsx'
import { sampleAdminApi, sampleAdminOrder } from '../../data/sampleAdminOps.js'
import { adminCancelReasons, formatAddress, orderStatusFlow, orderStatusLabel } from '../../data/sampleMyPage.js'
import { useAdminAction } from '../../hooks/useAdminAction.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { formatDate, won } from '../../utils/format.js'
import { particle } from '../../utils/particle.js'

// M-03 주문 상세 (F-ADM-10 상세 · 11 배송 상태 변경 · 12 관리자 취소, F-ORD-06 이력 · 07 취소 사유).
// 배송 상태는 한 단계씩만 넘긴다. 실제 배송·송장 추적은 하지 않는다. 취소는 배송 중이 되기 전까지만.
// API: GET /api/admin/orders/{id} · /history · PATCH /{id}/status · POST /{id}/cancel { cancelReason, reasonDetail }
const serverApi = { advanceOrder, adminCancelOrder }

// 번호가 바뀌면 새로 시작한다 (앞 화면의 안내와 입력이 남지 않게)
export default function AdminOrderDetailPage() {
  const { orderId } = useParams()
  return <OrderDetail key={orderId} orderId={orderId} />
}

function OrderDetail({ orderId }) {
  const work = useCart().source === 'sample' ? sampleAdminApi : serverApi
  const { version, notice, run } = useAdminAction()
  const request = useMemberRequest({ orderId, version }, fetchAdminOrder, sampleAdminOrder)
  const o = request.data
  const [cancelOpen, setCancelOpen] = useState(false)
  const [code, setCode] = useState('')
  const [detail, setDetail] = useState('')
  const [error, setError] = useState('')

  if (!o && !request.missing) return <div className="my-sub"><LoadState request={request} loading="주문을 불러오는 중이에요…" title="주문을 불러오지 못했어요" /></div>
  if (!o) return <div className="my-sub"><Empty title="주문을 찾을 수 없어요"><Link className="btn secondary" to="/admin/orders">주문 목록으로</Link></Empty></div>

  const { orderer, next } = o
  const step = orderStatusFlow.indexOf(o.status)
  const handleAdvance = () => {
    if (!window.confirm(`주문 ${o.orderId}번을 ‘${orderStatusLabel[next]}’${particle(orderStatusLabel[next], '으로/로')} 바꿀까요? 되돌릴 수 없어요.`)) return
    run(() => work.advanceOrder(o.orderId, next), `‘${orderStatusLabel[next]}’${particle(orderStatusLabel[next], '으로/로')} 바꿨어요.`)
  }
  const handleCancel = async (e) => {
    e.preventDefault()
    const text = code === 'OTHER' ? detail.trim() : ''
    if (!code || (code === 'OTHER' && !text)) { setError(code ? '기타 사유를 입력해 주세요.' : '취소 사유를 골라 주세요.'); return }
    setError('')
    if (await run(() => work.adminCancelOrder(o.orderId, code, text), '주문을 취소했어요. 결제 취소와 재고 복구도 함께 처리했어요.')) setCancelOpen(false)
  }

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow={`Order #${o.orderId}`} title={`주문 ${o.orderId}`} desc={`${formatDate(o.orderedAt)} 주문 · ${orderer.nickname}${orderer.name ? `(${orderer.name})` : ''}`}>
        <Link className="link" to="/admin/orders">← 주문 목록</Link>
      </MyHead>
      <ActionNotice notice={notice} />

      <section className="admin-section" aria-labelledby="ao-status">
        <h2 id="ao-status">배송 상태 <OrderStatus status={o.status} /></h2>
        {o.status !== 'CANCELED' && (
          <ol className="fit-flow admin-steps" aria-label="배송 단계">
            {orderStatusFlow.map((s, i) => (
              <li key={s} className={i < step ? 'is-done' : i === step ? 'is-now' : ''}><span>{i + 1}</span>{orderStatusLabel[s]}</li>
            ))}
          </ol>
        )}
        <div className="admin-order-actions">
          {next && <button type="button" className="btn" onClick={handleAdvance}>‘{orderStatusLabel[next]}’{particle(orderStatusLabel[next], '으로/로')} 넘기기</button>}
          {o.cancelable && !cancelOpen && <button type="button" className="btn secondary admin-danger" onClick={() => setCancelOpen(true)}>주문 취소</button>}
          {!next && o.status !== 'CANCELED' && <p className="muted">배송이 끝난 주문이에요.</p>}
          {o.status === 'SHIPPING' && <p className="muted">배송 중인 주문은 취소할 수 없어요.</p>}
          {o.status === 'CANCELED' && <p className="muted">취소된 주문은 상태를 바꿀 수 없어요. {o.cancelReason && `사유: ${o.cancelReason}`}</p>}
        </div>
        {cancelOpen && o.cancelable && (
          <form className="admin-cancel" onSubmit={handleCancel} noValidate>
            <fieldset>
              <legend className="form-label">관리자 취소 사유</legend>
              {adminCancelReasons.map((r) => (
                <label key={r.code} className="check-inline">
                  <input type="radio" name="ao-reason" value={r.code} checked={code === r.code} onChange={() => { setCode(r.code); setError('') }} /> {r.label}
                </label>
              ))}
            </fieldset>
            {code === 'OTHER' && <textarea rows={2} maxLength={200} value={detail} onChange={(e) => setDetail(e.target.value)} aria-label="기타 사유" placeholder="취소 사유를 적어 주세요" />}
            {error && <p className="field-error" role="alert">{error}</p>}
            <p className="field-hint">취소하면 결제가 취소되고 재고가 돌아가요. 회원 주문 내역에도 사유가 보여요.</p>
            <div className="actions">
              <button type="button" className="btn secondary" onClick={() => { setCancelOpen(false); setError('') }}>닫기</button>
              <button type="submit" className="btn admin-danger-btn">주문 취소하기</button>
            </div>
          </form>
        )}
      </section>

      <div className="admin-two">
        <section className="admin-section" aria-labelledby="ao-items">
          <h2 id="ao-items">주문 상품</h2>
          <ul className="admin-order-items">
            {o.items.map((i) => (
              <li key={i.orderItemId}>
                <img src={i.product.imageUrl} alt="" />
                <div><p className="admin-product-name">{i.product.name}</p><p className="muted">{i.option} · {i.quantity}개</p></div>
                <strong>{won(i.unitPrice * i.quantity)}</strong>
              </li>
            ))}
          </ul>
          <dl className="admin-dl">
            <div><dt>결제 금액</dt><dd><strong>{won(o.totalAmount)}</strong> (모의 결제)</dd></div>
            <div><dt>결제 수단</dt><dd>{o.paymentMethod}</dd></div>
            <div><dt>결제 상태</dt><dd>{o.paymentStatus}</dd></div>
          </dl>
        </section>
        <section className="admin-section" aria-labelledby="ao-ship">
          <h2 id="ao-ship">배송지 · 주문자</h2>
          <dl className="admin-dl">
            <div><dt>받는 분</dt><dd>{o.shipping.recipient}</dd></div>
            <div><dt>연락처</dt><dd>{o.shipping.phone}</dd></div>
            <div><dt>주소</dt><dd>{formatAddress(o.shipping)}</dd></div>
            <div><dt>요청사항</dt><dd>{o.shipping.request || '-'}</dd></div>
            <div><dt>주문자</dt><dd><Link className="link" to={`/admin/members/${orderer.memberId}`}>{orderer.nickname}</Link>{orderer.email && ` · ${orderer.email}`}</dd></div>
          </dl>
        </section>
      </div>

      <section className="admin-section" aria-labelledby="ao-history">
        <h2 id="ao-history">상태 이력</h2>
        <table className="admin-table admin-mini-table">
          <thead><tr><th scope="col">시각</th><th scope="col">이전</th><th scope="col">이후</th><th scope="col">처리자</th><th scope="col">사유</th></tr></thead>
          <tbody>{o.history.map((h, i) => (
            <tr key={i}><td>{h.at}</td><td>{h.from ? orderStatusLabel[h.from] : '-'}</td><td>{orderStatusLabel[h.to]}</td><td>{h.actor}</td><td className="admin-wrap">{h.reason || '-'}</td></tr>
          ))}</tbody>
        </table>
      </section>
    </div>
  )
}
