import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { cancelOrder, fetchOrder } from '../../api/orderApi.js'
import { Empty } from '../../components/common/Empty.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { cancelSampleOrder, memberCancelReasons, sampleOrder } from '../../data/sampleMyPage.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { won } from '../../utils/format.js'

// S-09 주문 취소·사유 선택 (F-ORD-05·07). 회원은 주문 완료 상태에서만 주문 전체를 취소한다(부분 취소 없음).
// 사유 선택은 필수, 기타는 직접 입력. 끝나면 S-08 주문 상세로 돌아간다.
// API: POST /api/orders/{orderId}/cancel { cancelReason, reasonDetail }
const DETAIL_MAX = 500

export default function OrderCancelPage() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const request = useMemberRequest({ orderId }, fetchOrder, sampleOrder)
  const order = request.data
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const sending = useRef(false) // 화면이 다시 그려지기 전에 또 눌러도 한 번만 보낸다

  if (request.loading || request.failed) return <div className="my-sub"><LoadState request={request} loading="주문을 불러오는 중이에요…" title="주문을 불러오지 못했어요" /></div>
  if (!order) {
    return (
      <Empty title="주문을 찾을 수 없어요" desc="본인 주문만 취소할 수 있어요.">
        <Link className="btn secondary" to="/orders">주문 내역으로</Link>
      </Empty>
    )
  }
  if (!order.cancelable) {
    return (
      <Empty title="이 주문은 취소할 수 없어요" desc="주문 완료 상태에서만 취소할 수 있어요. 배송 준비가 시작된 주문은 고객센터로 문의해 주세요.">
        <Link className="btn secondary" to={`/orders/${order.orderId}`}>주문 상세로</Link>
      </Empty>
    )
  }

  const goDetail = (message) => navigate(`/orders/${order.orderId}`, { replace: true, state: { message } })
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (sending.current) return
    if (!reason) { setError('취소 사유를 골라 주세요.'); document.getElementById('cancel-reason-0')?.focus(); return }
    if (reason === 'OTHER' && !detail.trim()) { setError('기타 사유를 입력해 주세요.'); document.getElementById('cancel-detail')?.focus(); return }
    setError('')
    sending.current = true
    setSubmitting(true)
    try {
      if (order.sample) cancelSampleOrder(order.orderId, reason, detail.trim())
      else await cancelOrder(order.orderId, { cancelReason: reason, reasonDetail: reason === 'OTHER' ? detail.trim() : null })
      goDetail('주문을 취소했어요. 결제 금액 전액이 취소돼요.')
    } catch (err) {
      const text = err.errors?.[0]?.message ?? err.message
      // 그사이 배송 준비가 시작됐거나 이미 취소된 주문: 바뀐 상태를 주문 상세에서 보여 준다
      if (err.code === 'ORDER_NOT_CANCELABLE') { goDetail(text); return }
      setError(err.status === 0 || err.status >= 500 ? '취소 결과를 확인하지 못했어요. 잠시 후 주문 상세에서 주문 상태를 확인해 주세요.' : text)
      sending.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="my-sub">
      <Link className="back-link" to={`/orders/${order.orderId}`}>← 주문 상세</Link>
      <MyHead eyebrow={`Order ${order.orderId}`} title="주문 취소" desc="주문 전체가 취소되고, 결제 금액은 전액 취소돼요. 일부 상품만 취소할 수는 없어요." />

      <section aria-labelledby="cancel-items" className="my-card">
        <h2 id="cancel-items" className="my-block-title">취소할 상품</h2>
        <ul className="cancel-items">
          {order.items.map((i) => (
            <li key={i.orderItemId}>
              <img src={i.product.imageUrl} alt="" width="56" height="56" />
              <span>{i.product.name}<span className="muted"> · {i.option} · {i.quantity}개</span></span>
              <span>{won(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="cancel-total"><span>환불 예정 금액</span><strong>{won(order.totalAmount)}</strong></p>
      </section>

      <form className="my-card my-form-card" onSubmit={handleSubmit} noValidate>
        <fieldset className="reason-set" aria-describedby={error ? 'cancel-error' : undefined}>
          <legend className="my-block-title">취소 사유 <span className="muted">(필수)</span></legend>
          {memberCancelReasons.map((r, idx) => (
            <label key={r.code} className="radio-field">
              <input id={`cancel-reason-${idx}`} type="radio" name="reason" value={r.code}
                checked={reason === r.code} onChange={() => { setReason(r.code); setError('') }} />
              <span>{r.label}</span>
            </label>
          ))}
          {reason === 'OTHER' && (
            <div className="form-field">
              <label htmlFor="cancel-detail" className="sr">기타 사유</label>
              <textarea id="cancel-detail" value={detail} maxLength={DETAIL_MAX} rows={3}
                placeholder="취소하시는 이유를 적어 주세요." onChange={(e) => setDetail(e.target.value)} />
              <p className="field-hint count-hint">{detail.length} / {DETAIL_MAX}</p>
            </div>
          )}
        </fieldset>
        {error && <p id="cancel-error" className="field-error" role="alert">{error}</p>}

        <div className="my-actions">
          <Link className="btn secondary" to={`/orders/${order.orderId}`}>돌아가기</Link>
          <button type="submit" className="btn" disabled={submitting}>{submitting ? '취소하는 중…' : '주문 취소하기'}</button>
        </div>
      </form>
    </div>
  )
}
