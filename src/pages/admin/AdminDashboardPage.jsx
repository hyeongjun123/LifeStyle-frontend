import { useState } from 'react'
import { fetchDashboard } from '../../api/adminDashboardApi.js'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { sampleDashboard, todayIso } from '../../data/sampleDashboard.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { won } from '../../utils/format.js'

// M-04 통계 대시보드 (F-ADM-13, 추가 기능). 기간별 회원·상품·주문·모의 결제액·카테고리 판매량·AI 이용을 본다.
// 금액은 실제 매출이 아니라 모의 결제 금액이다. 날짜는 한국 시각 기준.
// API: GET /api/admin/dashboard?period=today|7d|30d|thisMonth|lastMonth 또는 from,to & unit=day|month
// 샘플 로그인에서는 같은 모양의 샘플(sampleDashboard)을 쓴다.
const periods = [['today', '오늘'], ['7d', '최근 7일'], ['30d', '최근 30일'], ['thisMonth', '이번 달'], ['lastMonth', '지난달'], ['custom', '직접 지정']]
const aiLabel = { AI_SEARCH: 'AI 검색', FITTING: '가상 피팅', FURNITURE_PLACEMENT: '가구 배치 (추가 기능)' }
const DAY = 86400000
const dayCount = (from, to) => Math.round((new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`)) / DAY) + 1
const money = (amount, currency) => (currency && currency !== 'KRW' ? `${Number(amount).toLocaleString()} ${currency}` : won(Math.round(Number(amount))))

export default function AdminDashboardPage() {
  const [period, setPeriod] = useState('7d')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [unit, setUnit] = useState('day')
  const [hover, setHover] = useState(null)
  const today = todayIso()
  const invalid = period === 'custom' && (!custom.from || !custom.to || custom.from > custom.to)
  const query = invalid ? { period: '7d', unit } : { period, ...(period === 'custom' ? custom : {}), unit }
  const request = useMemberRequest(query, fetchDashboard, sampleDashboard)
  const data = invalid ? null : request.data

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="Dashboard" title="통계 대시보드" desc="추가 기능 · 금액은 실제 매출이 아니라 모의 결제 금액이고, 날짜는 한국 시각 기준이에요." />

      <div className="admin-dash-filters">
        <div className="chip-row" role="group" aria-label="기간">
          {periods.map(([v, label]) => <button key={v} type="button" className="chip" aria-pressed={period === v} onClick={() => { setPeriod(v); setHover(null) }}>{label}</button>)}
        </div>
        {period === 'custom' && (
          <div className="admin-search">
            <input type="date" aria-label="시작일" value={custom.from} max={today} onChange={(e) => setCustom({ ...custom, from: e.target.value })} />
            <span aria-hidden="true">~</span>
            <input type="date" aria-label="종료일" value={custom.to} max={today} onChange={(e) => setCustom({ ...custom, to: e.target.value })} />
          </div>
        )}
        <div className="segmented admin-unit-toggle" role="group" aria-label="집계 단위">
          <button type="button" aria-pressed={unit === 'day'} onClick={() => { setUnit('day'); setHover(null) }}>일별</button>
          <button type="button" aria-pressed={unit === 'month'} onClick={() => { setUnit('month'); setHover(null) }}>월별</button>
        </div>
      </div>

      {invalid ? <p className="notice">시작일과 종료일을 고르세요. 시작일이 종료일보다 늦을 수 없어요.</p>
        : request.missing && request.error ? <p className="notice" role="alert">{request.error.errors?.[0]?.message ?? request.error.message}</p>
          : !data ? <LoadState request={request} loading="통계를 불러오는 중이에요…" title="통계를 불러오지 못했어요" />
            : <Dashboard data={data} hover={hover} setHover={setHover} loading={request.loading} />}
    </div>
  )
}

function Dashboard({ data, hover, setHover, loading }) {
  const { period, members, products, orders } = data
  const days = dayCount(period.from, period.to)
  const bars = data.series.map((p) => ({
    ...p, label: period.unit === 'day' ? p.date.slice(5).replace('-', '.') : p.date.slice(0, 7).replace('-', '.'),
  }))
  const max = Math.max(1, ...bars.map((b) => b.paidAmount))
  const categorySales = [...data.categorySales].sort((a, b) => b.quantity - a.quantity)
  const maxQty = Math.max(1, ...categorySales.map((c) => c.quantity))
  // 이용 기록이 없는 기능도 0으로 보여 준다
  const aiUsages = Object.keys(aiLabel).map((featureType) => data.aiUsages.find((a) => a.featureType === featureType)
    ?? { featureType, requestCount: 0, callCount: 0, successRate: null, averageSeconds: null, cost: 0, costCurrency: null })
  const cards = [
    ['전체 회원', `${members.total}명`, `신규 ${members.newMembers}명 · 로그인 ${members.loggedIn}명 · 활성 ${members.active}명`],
    ['판매 상품', `${products.onSale + products.soldOut}개`, `품절 ${products.soldOut}개 · 판매 중지 ${products.stopped}개`],
    ['주문', `${orders.orderCount}건`, `취소 ${orders.cancelCount}건`],
    ['모의 결제액', won(orders.paidAmount), '취소 제외 · 실제 매출 아님'],
  ]

  return (
    <div aria-busy={loading}>
      <p className="muted admin-dash-range">{period.from.replaceAll('-', '. ')} ~ {period.to.replaceAll('-', '. ')} · {days}일</p>
      <div className="admin-cards">
        {cards.map(([label, value, hint]) => (
          <div key={label} className="admin-card"><p className="admin-card-label">{label}</p><p className="admin-card-value">{value}</p><p className="muted">{hint}</p></div>
        ))}
      </div>

      <section className="admin-section" aria-labelledby="dash-amount">
        <h2 id="dash-amount">{period.unit === 'day' ? '일별' : '월별'} 모의 결제액</h2>
        <div className="admin-chart" onMouseLeave={() => setHover(null)}>
          <div className="admin-chart-plot">
            {[1, 0.5].map((g) => <span key={g} className="admin-chart-grid" style={{ bottom: `${g * 100}%` }}><em>{won(Math.round(max * g / 10000) * 10000)}</em></span>)}
            {bars.map((b, i) => (
              <button key={b.date} type="button" className={`admin-chart-col${hover === i ? ' is-hover' : ''}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)}
                aria-label={`${b.label} 모의 결제액 ${won(b.paidAmount)}, 주문 ${b.orderCount}건`}>
                <span className="admin-chart-bar" style={{ height: `${(b.paidAmount / max) * 100}%` }} />
              </button>
            ))}
            {hover !== null && bars[hover] && (
              <div className="admin-chart-tip" style={{ left: `${((hover + 0.5) / bars.length) * 100}%` }} role="status">
                <strong>{bars[hover].label}</strong><br />{won(bars[hover].paidAmount)}<br />
                <span>주문 {bars[hover].orderCount}건 · 취소 {bars[hover].cancelCount}건 · 신규 회원 {bars[hover].newMembers}명</span>
              </div>
            )}
          </div>
          <div className="admin-chart-axis">
            {bars.map((b, i) => <span key={b.date}>{bars.length <= 12 || i % Math.ceil(bars.length / 10) === 0 ? b.label : ''}</span>)}
          </div>
        </div>
        <p className="field-hint">막대에 마우스를 올리면 그날 주문·취소 건수와 신규 회원을 볼 수 있어요. 하루 평균 {won(Math.round(orders.paidAmount / days))}.</p>
      </section>

      <div className="admin-two">
        <section className="admin-section" aria-labelledby="dash-cat">
          <h2 id="dash-cat">카테고리별 판매량</h2>
          <ul className="admin-hbars">
            {categorySales.map((c) => (
              <li key={c.categoryId} title={`${c.groupName} · ${won(c.amount)}`}>
                <span>{c.categoryName}</span><span className="admin-hbar"><span style={{ width: `${(c.quantity / maxQty) * 100}%` }} /></span><span>{c.quantity}개</span>
              </li>
            ))}
          </ul>
          <p className="field-hint">취소된 주문은 빼고 세요.</p>
        </section>
        <section className="admin-section" aria-labelledby="dash-ai">
          <h2 id="dash-ai">AI 이용</h2>
          <table className="admin-table admin-mini-table">
            <thead><tr><th scope="col">기능</th><th scope="col">횟수</th><th scope="col">성공률</th><th scope="col">평균 시간</th><th scope="col">비용</th></tr></thead>
            <tbody>{aiUsages.map((a) => (
              <tr key={a.featureType}>
                <td>{aiLabel[a.featureType] ?? a.featureType}</td>
                <td>{a.requestCount}회</td>
                <td>{a.successRate == null ? '–' : `${Math.round(a.successRate)}%`}</td>
                <td>{a.averageSeconds == null ? '–' : `${Math.round(a.averageSeconds * 10) / 10}초`}</td>
                <td>{money(a.cost, a.costCurrency)}</td>
              </tr>
            ))}</tbody>
          </table>
          <p className="field-hint">비용은 AI 이용 기록의 예상 비용 합계예요. 성공률은 끝난 요청 기준이에요.</p>
        </section>
      </div>
    </div>
  )
}
