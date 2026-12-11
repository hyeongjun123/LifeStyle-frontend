import { Link, useSearchParams } from 'react-router-dom'
import { fetchOrderCounts, fetchOrders } from '../../api/orderApi.js'
import { Empty } from '../../components/common/Empty.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { Pager } from '../../components/common/Pager.jsx'
import { OrderRow } from '../../components/order/OrderRow.jsx'
import { orderStatusLabel, sampleOrderCounts, sampleOrderPage } from '../../data/sampleMyPage.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'

// S-07 주문 내역 (F-MYP-03). 본인 주문을 최신순으로, 상태로 거를 수 있다.
// API: GET /api/orders?status=&page=
const filters = ['ALL', ...Object.keys(orderStatusLabel)]

export default function OrdersPage() {
  const [params, setParams] = useSearchParams()
  const status = filters.includes(params.get('status')) ? params.get('status') : 'ALL'
  const page = /^[1-9]\d{0,5}$/.test(params.get('page') ?? '') ? Number(params.get('page')) : 1
  const orders = useMemberRequest({ status: status === 'ALL' ? '' : status, page }, fetchOrders, sampleOrderPage)
  const counts = useMemberRequest({}, fetchOrderCounts, sampleOrderCounts).data
  const countOf = (f) => (f === 'ALL' ? Object.values(counts).reduce((sum, n) => sum + n, 0) : counts[f])
  const search = (next) => `?${new URLSearchParams({ ...(status !== 'ALL' && { status }), ...next })}`

  return (
    <div className="my-sub">
      <MyHead eyebrow="Orders" title="주문·배송 조회" desc="최근 주문부터 보여 드려요. 주문 완료 상태에서만 취소할 수 있어요." />

      <div className="chip-row" role="group" aria-label="주문 상태로 거르기">
        {filters.map((f) => (
          <button key={f} type="button" className="chip" aria-pressed={status === f}
            onClick={() => setParams(f === 'ALL' ? {} : { status: f })}>
            {f === 'ALL' ? '전체' : orderStatusLabel[f]}
            {counts && <span className="chip-count">{countOf(f)}</span>}
          </button>
        ))}
      </div>

      {!orders.data ? (
        <LoadState request={orders} loading="주문 내역을 불러오는 중이에요…" title="주문 내역을 불러오지 못했어요" />
      ) : orders.data.items.length > 0 ? (
        <div aria-busy={orders.loading}>
          <ul className="my-orders">
            {orders.data.items.map((o) => <OrderRow key={o.orderId} order={o} />)}
          </ul>
          <Pager page={page} totalPages={orders.data.totalPages} label="주문 내역 페이지" linkTo={(n) => ({ search: search(n > 1 ? { page: n } : {}) })} />
        </div>
      ) : (
        <Empty title="해당하는 주문이 없어요" desc="다른 상태를 선택하거나 상품을 둘러보세요.">
          <Link className="btn secondary" to="/list/all">상품 보러 가기</Link>
        </Empty>
      )}
    </div>
  )
}
