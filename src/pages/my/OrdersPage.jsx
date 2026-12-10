import { Link, useSearchParams } from 'react-router-dom'
import { Empty } from '../../components/common/Empty.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { OrderRow } from '../../components/order/OrderRow.jsx'
import { orderStatusLabel, sampleOrders } from '../../data/sampleMyPage.js'

// S-07 주문 내역 (F-MYP-03). 본인 주문을 최신순으로, 상태로 거를 수 있다. API 연결 전 샘플 데이터.
const filters = ['ALL', ...Object.keys(orderStatusLabel)]

export default function OrdersPage() {
  const [params, setParams] = useSearchParams()
  const status = filters.includes(params.get('status')) ? params.get('status') : 'ALL'
  const orders = status === 'ALL' ? sampleOrders : sampleOrders.filter((o) => o.status === status)

  return (
    <div className="my-sub">
      <MyHead eyebrow="Orders" title="주문·배송 조회" desc="최근 주문부터 보여 드려요. 주문 완료 상태에서만 취소할 수 있어요." />

      <div className="chip-row" role="group" aria-label="주문 상태로 거르기">
        {filters.map((f) => (
          <button key={f} type="button" className="chip" aria-pressed={status === f}
            onClick={() => setParams(f === 'ALL' ? {} : { status: f })}>
            {f === 'ALL' ? '전체' : orderStatusLabel[f]}
            <span className="chip-count">{f === 'ALL' ? sampleOrders.length : sampleOrders.filter((o) => o.status === f).length}</span>
          </button>
        ))}
      </div>

      {orders.length > 0 ? (
        <ul className="my-orders">
          {orders.map((o) => <OrderRow key={o.orderId} order={o} />)}
        </ul>
      ) : (
        <Empty title="해당하는 주문이 없어요" desc="다른 상태를 선택하거나 상품을 둘러보세요.">
          <Link className="btn secondary" to="/list/all">상품 보러 가기</Link>
        </Empty>
      )}
    </div>
  )
}
