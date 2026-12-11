import { Link, useParams } from 'react-router-dom'
import { fetchOrder } from '../../api/orderApi.js'
import { Empty } from '../../components/common/Empty.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { formatAddress, sampleOrder } from '../../data/sampleMyPage.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { won } from '../../utils/format.js'

// S-06 주문 완료 (F-ORD-04). 주문 번호·결제 금액·주문 완료 상태를 보여 준다. 본인 주문만(타인 403).
// API: GET /api/orders/{orderId}
export default function OrderCompletePage() {
  usePageTitle('주문 완료')
  const { orderId } = useParams()
  const request = useMemberRequest({ orderId }, fetchOrder, sampleOrder)
  const order = request.data
  if (request.loading || request.failed) {
    return (
      <div className="cart-page">
        <LoadState request={request} loading="주문을 확인하는 중이에요…" title="주문을 불러오지 못했어요" desc="결제는 끝났을 수 있어요. 잠시 후 다시 확인해 주세요." />
      </div>
    )
  }
  if (!order) {
    return (
      <div className="cart-page">
        <Empty title="주문을 찾을 수 없어요" desc="본인 주문만 볼 수 있어요.">
          <Link className="btn secondary" to="/orders">주문 내역으로</Link>
        </Empty>
      </div>
    )
  }

  const [first, ...rest] = order.items.map((i) => i.product.name)
  return (
    <div className="cart-page complete-page">
      <section className="complete-card" aria-labelledby="complete-title">
        <span className="complete-mark" aria-hidden="true">✓</span>
        <p className="eyebrow">Order Complete</p>
        <h1 id="complete-title">주문이 완료됐어요</h1>
        <p className="muted">주문번호 <strong className="complete-no">{order.orderId}</strong></p>

        <dl className="my-info complete-info">
          <div><dt>주문 상품</dt><dd>{rest.length ? `${first} 외 ${rest.length}건` : first}</dd></div>
          <div><dt>결제 수단</dt><dd>{order.paymentMethod}</dd></div>
          <div><dt>받는 분</dt><dd>{order.shipping.recipient} · {order.shipping.phone}</dd></div>
          <div><dt>배송지</dt><dd>{formatAddress(order.shipping)}</dd></div>
          {order.shipping.request && <div><dt>요청사항</dt><dd>{order.shipping.request}</dd></div>}
          <div className="my-info-total"><dt>결제 금액</dt><dd>{won(order.totalAmount)}</dd></div>
        </dl>

        <p className="muted complete-note">배송 준비가 시작되기 전까지는 주문 상세에서 취소할 수 있어요.</p>
        <div className="actions complete-actions">
          <Link className="btn secondary" to="/list/all">쇼핑 계속하기</Link>
          <Link className="btn" to={`/orders/${order.orderId}`}>주문 상세 보기</Link>
        </div>
      </section>
    </div>
  )
}
