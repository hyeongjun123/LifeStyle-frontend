import { Link, useLocation, useParams } from 'react-router-dom'
import { Empty } from '../../components/common/Empty.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { OrderStatus } from '../../components/order/OrderRow.jsx'
import { findSampleOrder, sampleReviews } from '../../data/sampleMyPage.js'
import { productPath } from '../../data/sampleProducts.js'
import { formatDate, won } from '../../utils/format.js'

// S-08 주문 상세 (F-MYP-04). 상품·수량·옵션·결제·배송지·요청사항.
// 배송 완료 상품에만 리뷰 작성(F-REV-02), 주문 완료 상태에서만 주문 취소(F-ORD-05).
export default function OrderDetailPage() {
  const { orderId } = useParams()
  const order = findSampleOrder(orderId)
  const message = useLocation().state?.message

  if (!order) {
    return (
      <Empty title="주문을 찾을 수 없어요" desc="본인 주문만 볼 수 있어요. 주문 번호를 확인해 주세요.">
        <Link className="btn secondary" to="/orders">주문 내역으로</Link>
      </Empty>
    )
  }

  const delivered = order.status === 'DELIVERED'
  return (
    <div className="my-sub">
      <Link className="back-link" to="/orders">← 주문 내역</Link>
      <MyHead eyebrow={`Order ${order.orderId}`} title="주문 상세" desc={`${formatDate(order.orderedAt)} 주문 · 주문번호 ${order.orderId}`}>
        <OrderStatus status={order.status} />
      </MyHead>

      {message && <p className="notice" role="status">{message}</p>}
      {order.status === 'CANCELED' && (
        <p className="notice">취소된 주문이에요. 취소 사유: {order.cancelReason}</p>
      )}

      <section aria-labelledby="od-items" className="my-section">
        <h2 id="od-items" className="my-block-title">주문 상품</h2>
        <ul className="od-items">
          {order.items.map((i) => (
            <li key={i.orderItemId} className="od-item">
              <Link to={productPath(i.product)}><img src={i.product.imageUrl} alt="" width="88" height="88" /></Link>
              <div>
                <Link className="od-item-name" to={productPath(i.product)}>{i.product.name}</Link>
                <p className="muted">{i.option} · {i.quantity}개</p>
                <p className="od-item-price">{won(i.unitPrice * i.quantity)}</p>
              </div>
              {delivered && (sampleReviews[i.orderItemId] ? (
                <div className="od-review">
                  <span className="od-review-stars" aria-label={`내 평점 ${sampleReviews[i.orderItemId].rating}점`}>{'★'.repeat(sampleReviews[i.orderItemId].rating)}</span>
                  <Link className="btn secondary" to={`/orders/${order.orderId}/items/${i.orderItemId}/review`}>리뷰 수정</Link>
                </div>
              ) : (
                <Link className="btn" to={`/orders/${order.orderId}/items/${i.orderItemId}/review`}>리뷰 쓰기</Link>
              ))}
            </li>
          ))}
        </ul>
      </section>

      <div className="my-grid my-grid--even">
        <section aria-labelledby="od-pay" className="my-card">
          <h2 id="od-pay" className="my-block-title">결제 정보</h2>
          <dl className="my-info">
            <div><dt>결제 수단</dt><dd>{order.paymentMethod}</dd></div>
            <div><dt>결제 상태</dt><dd>{order.paymentStatus}</dd></div>
            <div><dt>상품 금액</dt><dd>{won(order.totalAmount)}</dd></div>
            <div><dt>배송비</dt><dd>무료</dd></div>
            <div className="my-info-total"><dt>총 결제 금액</dt><dd>{won(order.totalAmount)}</dd></div>
          </dl>
        </section>
        <section aria-labelledby="od-ship" className="my-card">
          <h2 id="od-ship" className="my-block-title">배송 정보</h2>
          <dl className="my-info">
            <div><dt>받는 분</dt><dd>{order.shipping.recipient}</dd></div>
            <div><dt>연락처</dt><dd>{order.shipping.phone}</dd></div>
            <div><dt>주소</dt><dd>{order.shipping.address}</dd></div>
            <div><dt>요청사항</dt><dd>{order.shipping.request || '없음'}</dd></div>
          </dl>
        </section>
      </div>

      {order.status === 'ORDERED' && (
        <div className="my-actions">
          <p className="muted">배송 준비가 시작되기 전까지 주문 전체를 취소할 수 있어요.</p>
          <Link className="btn secondary" to={`/orders/${order.orderId}/cancel`}>주문 취소</Link>
        </div>
      )}
    </div>
  )
}
