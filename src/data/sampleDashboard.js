import { adminProducts } from './sampleAdmin.js'
import { adminMembers } from './sampleAdminOps.js'
import { subCategories } from './sampleProducts.js'

// 통계 대시보드 샘플. 서버 응답(GET /api/admin/dashboard)과 같은 모양을 만든다.
// 주문·AI 수치는 날짜로 정해지는 가짜 값이라 새로고침해도 같다. 날짜는 한국 시각 기준.
const DAY = 86400000
const iso = (d) => d.toLocaleDateString('sv-SE')
export const todayIso = () => iso(new Date())

/** 기간 이름 → [시작일, 종료일] (종료일 포함) */
export function rangeOf(period, from, to) {
  const today = todayIso()
  const t = new Date(`${today}T00:00:00`)
  const back = (n) => iso(new Date(t.getTime() - n * DAY))
  if (period === 'today') return [today, today]
  if (period === '7d') return [back(6), today]
  if (period === '30d') return [back(29), today]
  if (period === 'thisMonth') return [`${today.slice(0, 8)}01`, today]
  if (period === 'lastMonth') return [iso(new Date(t.getFullYear(), t.getMonth() - 1, 1)), iso(new Date(t.getFullYear(), t.getMonth(), 0))]
  return [from, to]
}

const seed = (s, k) => { let h = k; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h }

export function sampleDashboard({ period, from: customFrom, to: customTo, unit }) {
  const [from, to] = rangeOf(period, customFrom, customTo)
  const days = []
  for (let d = new Date(`${from}T00:00:00`); iso(d) <= to; d = new Date(d.getTime() + DAY)) {
    const date = iso(d)
    const orderCount = 3 + (seed(date, 7) % 9)
    const cancelCount = seed(date, 3) % 3 === 0 ? 1 : 0
    const newMembers = adminMembers.filter((m) => m.joinedAt === date).length
    days.push({ date, newMembers, orderCount, cancelCount, paidAmount: (orderCount - cancelCount) * (90000 + (seed(date, 11) % 120) * 1000) })
  }
  const series = unit === 'day' ? days : Object.values(days.reduce((acc, d) => {
    const key = `${d.date.slice(0, 8)}01`
    acc[key] ??= { date: key, newMembers: 0, orderCount: 0, cancelCount: 0, paidAmount: 0 }
    for (const k of ['newMembers', 'orderCount', 'cancelCount', 'paidAmount']) acc[key][k] += d[k]
    return acc
  }, {}))
  const sum = (k) => days.reduce((s, d) => s + d[k], 0)
  const orderCount = sum('orderCount')
  const live = adminMembers.filter((m) => m.status !== 'WITHDRAWN')
  const products = adminProducts.filter((p) => p.saleStatus !== 'DELETED')
  return {
    period: { from, to, unit },
    members: {
      total: live.length, active: adminMembers.filter((m) => m.status === 'ACTIVE').length,
      newMembers: sum('newMembers'), loggedIn: Math.min(live.length, Math.round(days.length * 1.5)),
    },
    products: {
      total: products.length, onSale: products.filter((p) => p.saleStatus === 'ON_SALE').length,
      soldOut: products.filter((p) => p.saleStatus === 'SOLD_OUT').length, stopped: products.filter((p) => p.saleStatus === 'STOPPED').length,
    },
    orders: { orderCount, cancelCount: sum('cancelCount'), paidAmount: sum('paidAmount') },
    categorySales: [...subCategories.clothes.map((c) => [c, '의류']), ...subCategories.furniture.map((c) => [c, '가구'])].map(([c, groupName], i) => {
      const quantity = Math.round(orderCount * ((seed(c.name, 13) % 10) + 2) / 40) + (i < 6 ? 1 : 0)
      return { categoryId: i + 4, categoryName: c.name, groupName, quantity, amount: quantity * 59000 }
    }),
    aiUsages: [['AI_SEARCH', 1, 97, 3.1, 4, 820], ['FITTING', 0.25, 91, 38.4, 60, 5400], ['FURNITURE_PLACEMENT', 0.08, 88, 44.2, 0, null]].map(([featureType, ratio, successRate, averageSeconds, cost, tokens]) => {
      const requestCount = Math.round(orderCount * 2.4 * ratio)
      return { featureType, requestCount, callCount: requestCount, successRate, averageSeconds, totalTokens: tokens && requestCount * tokens, cost: requestCount * cost, costCurrency: 'KRW' }
    }),
    series,
  }
}
