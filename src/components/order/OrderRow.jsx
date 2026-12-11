import { Link } from 'react-router-dom'
import { orderStatusLabel } from '../../data/sampleMyPage.js'
import { formatDate, won } from '../../utils/format.js'

// 주문 상태 글자 (주문 완료·배송 준비·배송 중·배송 완료·주문 취소)
export function OrderStatus({ status }) {
  return <span className={`order-status order-status--${status.toLowerCase()}`}>{orderStatusLabel[status]}</span>
}

// 주문 한 줄: 마이페이지 최근 주문과 주문 내역(S-07)에서 같이 쓴다.
// 주문 완료는 취소 버튼(F-MYP-03), 배송 완료는 리뷰 쓰기(주문 상세에서 상품별로 작성).
// 리뷰 쓰기 화면이 아직 샘플이라 실제 주문(order.sample 없음)에는 버튼을 보이지 않는다.
export function OrderRow({ order }) {
  const [first, ...rest] = order.items
  const title = rest.length ? `${first.product.name} 외 ${rest.length}건` : first.product.name
  return (
    <li className="my-order">
      <img src={first.product.imageUrl} alt="" width="72" height="72" loading="lazy" />
      <div className="my-order-main">
        <p className="my-order-meta">{formatDate(order.orderedAt)} · 주문번호 {order.orderId}</p>
        <Link className="my-order-title" to={`/orders/${order.orderId}`}>{title}</Link>
        <p className="my-order-price">{won(order.totalAmount)}</p>
      </div>
      <div className="my-order-side">
        <OrderStatus status={order.status} />
        {order.cancelable && <Link className="btn secondary" to={`/orders/${order.orderId}/cancel`}>주문 취소</Link>}
        {order.sample && order.status === 'DELIVERED' && <Link className="btn secondary" to={`/orders/${order.orderId}`}>리뷰 쓰기</Link>}
      </div>
    </li>
  )
}
