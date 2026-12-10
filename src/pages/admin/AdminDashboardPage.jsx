import { useState } from 'react'
import { MyHead } from '../../components/common/MyHead.jsx'
import { adminProducts } from '../../data/sampleAdmin.js'
import { adminMembers } from '../../data/sampleAdminOps.js'
import { subCategories } from '../../data/sampleProducts.js'
import { won } from '../../utils/format.js'

// M-04 통계 대시보드 (F-ADM-13, 추가 기능). 기간별 회원·상품·주문·모의 결제액·카테고리 판매량·AI 이용을 본다.
// 금액은 실제 매출이 아니라 모의 결제 금액이다. 날짜는 한국 시각 기준.
// API: GET /api/admin/stats?period=today|7d|30d|thisMonth|lastMonth 또는 from,to & unit=day|month
const periods = [['today', '오늘'], ['7d', '최근 7일'], ['30d', '최근 30일'], ['thisMonth', '이번 달'], ['lastMonth', '지난달'], ['custom', '직접 지정']]
const DAY = 86400000
const iso = (d) => d.toLocaleDateString('sv-SE')
const today = iso(new Date())

function range(period, from, to) {
  const t = new Date(`${today}T00:00:00`)
  const back = (n) => iso(new Date(t.getTime() - n * DAY))
  if (period === 'today') return [today, today]
  if (period === '7d') return [back(6), today]
  if (period === '30d') return [back(29), today]
  if (period === 'thisMonth') return [`${today.slice(0, 8)}01`, today]
  if (period === 'lastMonth') {
    const first = new Date(t.getFullYear(), t.getMonth() - 1, 1)
    return [iso(first), iso(new Date(t.getFullYear(), t.getMonth(), 0))]
  }
  return [from, to]
}

// 날짜로 정해지는 샘플 값 (새로고침해도 같다)
const seed = (s, k) => { let h = k; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h }
function daily(from, to) {
  const out = []
  for (let d = new Date(`${from}T00:00:00`); iso(d) <= to; d = new Date(d.getTime() + DAY)) {
    const key = iso(d)
    const orders = 3 + (seed(key, 7) % 9)
    const canceled = seed(key, 3) % 3 === 0 ? 1 : 0
    out.push({ date: key, orders, canceled, amount: (orders - canceled) * (90000 + (seed(key, 11) % 120) * 1000) })
  }
  return out
}

const aiTypes = [['AI 검색', 1, 0.97, 3.1, 4], ['가상 피팅', 0.25, 0.91, 38.4, 60], ['가구 배치 (추가 기능)', 0.08, 0.88, 44.2, 70]]

export default function AdminDashboardPage() {
  const [period, setPeriod] = useState('7d')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [unit, setUnit] = useState('day')
  const [hover, setHover] = useState(null)
  const [from, to] = range(period, custom.from, custom.to)
  const invalid = period === 'custom' && (!from || !to || from > to)
  const days = invalid ? [] : daily(from, to)

  // 월별 묶기
  const bars = unit === 'day' ? days.map((d) => ({ ...d, label: d.date.slice(5).replace('-', '.') })) : Object.values(days.reduce((acc, d) => {
    const k = d.date.slice(0, 7)
    acc[k] ??= { date: k, label: k.replace('-', '.'), orders: 0, canceled: 0, amount: 0 }
    acc[k].orders += d.orders; acc[k].canceled += d.canceled; acc[k].amount += d.amount
    return acc
  }, {}))
  const sum = (k) => days.reduce((s, d) => s + d[k], 0)
  const orders = sum('orders')
  const max = Math.max(1, ...bars.map((b) => b.amount))
  const categorySales = [...subCategories.clothes, ...subCategories.furniture]
    .map((c, i) => ({ name: c.name, qty: Math.round(orders * ((seed(c.name, 13) % 10) + 2) / 40) + (i < 6 ? 1 : 0) }))
    .sort((a, b) => b.qty - a.qty)
  const maxQty = Math.max(1, ...categorySales.map((c) => c.qty))
  const n = days.length || 1
  const cards = [
    ['전체 회원', `${adminMembers.filter((m) => m.status !== 'WITHDRAWN').length}명`, `신규 ${invalid ? 0 : adminMembers.filter((m) => m.joinedAt >= from && m.joinedAt <= to).length}명 · 활성 ${adminMembers.filter((m) => m.status === 'ACTIVE').length}명`],
    ['판매 상품', `${adminProducts.filter((p) => p.saleStatus === 'ON_SALE' || p.saleStatus === 'SOLD_OUT').length}개`, `품절 ${adminProducts.filter((p) => p.saleStatus === 'SOLD_OUT').length}개`],
    ['주문', `${orders}건`, `취소 ${sum('canceled')}건`],
    ['모의 결제액', won(sum('amount')), '취소 제외 · 실제 매출 아님'],
  ]

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="Dashboard" title="통계 대시보드" desc="추가 기능 · 주문·AI 수치는 샘플이에요. 금액은 모의 결제 금액이고, 날짜는 한국 시각 기준이에요." />

      <div className="admin-dash-filters">
        <div className="chip-row" role="group" aria-label="기간">
          {periods.map(([v, label]) => <button key={v} type="button" className="chip" aria-pressed={period === v} onClick={() => setPeriod(v)}>{label}</button>)}
        </div>
        {period === 'custom' && (
          <div className="admin-search">
            <input type="date" aria-label="시작일" value={custom.from} max={today} onChange={(e) => setCustom({ ...custom, from: e.target.value })} />
            <span aria-hidden="true">~</span>
            <input type="date" aria-label="종료일" value={custom.to} max={today} onChange={(e) => setCustom({ ...custom, to: e.target.value })} />
          </div>
        )}
        <div className="segmented admin-unit-toggle" role="group" aria-label="집계 단위">
          <button type="button" aria-pressed={unit === 'day'} onClick={() => setUnit('day')}>일별</button>
          <button type="button" aria-pressed={unit === 'month'} onClick={() => setUnit('month')}>월별</button>
        </div>
      </div>
      {invalid ? <p className="notice">시작일과 종료일을 고르세요. 시작일이 종료일보다 늦을 수 없어요.</p> : (
        <>
          <p className="muted admin-dash-range">{from.replaceAll('-', '. ')} ~ {to.replaceAll('-', '. ')} · {days.length}일</p>
          <div className="admin-cards">
            {cards.map(([label, value, hint]) => (
              <div key={label} className="admin-card"><p className="admin-card-label">{label}</p><p className="admin-card-value">{value}</p><p className="muted">{hint}</p></div>
            ))}
          </div>

          <section className="admin-section" aria-labelledby="dash-amount">
            <h2 id="dash-amount">{unit === 'day' ? '일별' : '월별'} 모의 결제액</h2>
            <div className="admin-chart" onMouseLeave={() => setHover(null)}>
              <div className="admin-chart-plot">
                {[1, 0.5].map((g) => <span key={g} className="admin-chart-grid" style={{ bottom: `${g * 100}%` }}><em>{won(Math.round(max * g / 10000) * 10000)}</em></span>)}
                {bars.map((b, i) => (
                  <button key={b.date} type="button" className={`admin-chart-col${hover === i ? ' is-hover' : ''}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)}
                    aria-label={`${b.label} 모의 결제액 ${won(b.amount)}, 주문 ${b.orders}건`}>
                    <span className="admin-chart-bar" style={{ height: `${(b.amount / max) * 100}%` }} />
                  </button>
                ))}
                {hover !== null && bars[hover] && (
                  <div className="admin-chart-tip" style={{ left: `${((hover + 0.5) / bars.length) * 100}%` }} role="status">
                    <strong>{bars[hover].label}</strong><br />{won(bars[hover].amount)}<br /><span>주문 {bars[hover].orders}건 · 취소 {bars[hover].canceled}건</span>
                  </div>
                )}
              </div>
              <div className="admin-chart-axis">
                {bars.map((b, i) => <span key={b.date}>{bars.length <= 12 || i % Math.ceil(bars.length / 10) === 0 ? b.label : ''}</span>)}
              </div>
            </div>
            <p className="field-hint">막대에 마우스를 올리면 그날 주문·취소 건수를 볼 수 있어요. 하루 평균 {won(Math.round(sum('amount') / n))}.</p>
          </section>

          <div className="admin-two">
            <section className="admin-section" aria-labelledby="dash-cat">
              <h2 id="dash-cat">카테고리별 판매량</h2>
              <ul className="admin-hbars">
                {categorySales.map((c) => (
                  <li key={c.name}><span>{c.name}</span><span className="admin-hbar"><span style={{ width: `${(c.qty / maxQty) * 100}%` }} /></span><span>{c.qty}개</span></li>
                ))}
              </ul>
            </section>
            <section className="admin-section" aria-labelledby="dash-ai">
              <h2 id="dash-ai">AI 이용</h2>
              <table className="admin-table admin-mini-table">
                <thead><tr><th scope="col">기능</th><th scope="col">횟수</th><th scope="col">성공률</th><th scope="col">평균 시간</th><th scope="col">비용</th></tr></thead>
                <tbody>{aiTypes.map(([name, ratio, ok, sec, cost]) => {
                  const count = Math.round(orders * 2.4 * ratio)
                  return <tr key={name}><td>{name}</td><td>{count}회</td><td>{Math.round(ok * 100)}%</td><td>{sec}초</td><td>{won(count * cost)}</td></tr>
                })}</tbody>
              </table>
              <p className="field-hint">비용은 AI 이용 기록의 모의 집계예요.</p>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
