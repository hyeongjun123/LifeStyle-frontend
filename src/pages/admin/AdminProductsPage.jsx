import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { MyHead } from '../../components/common/MyHead.jsx'
import {
  adminProducts, categoryLabel, deleteAdminProduct, saleStatusLabel, setSaleStatus, totalStock,
} from '../../data/sampleAdmin.js'
import { won } from '../../utils/format.js'

// M-01 상품 관리 목록 (F-ADM-02 목록 · F-ADM-06 판매 상태·삭제). 판매 중지·삭제 상품도 보인다.
// API: GET /api/admin/products?saleStatus&categoryId&keyword · PATCH /{id}/status · DELETE /{id}
const statuses = ['ON_SALE', 'SOLD_OUT', 'STOPPED', 'DELETED']

export default function AdminProductsPage() {
  const { state } = useLocation()
  const [params, setParams] = useSearchParams()
  const [, setVersion] = useState(0) // 샘플 저장소를 바꾼 뒤 다시 그리기
  const [notice, setNotice] = useState(state?.message ?? '')
  const status = params.get('status') ?? ''
  const category = params.get('category') ?? ''
  const keyword = params.get('keyword') ?? ''
  const [draft, setDraft] = useState(keyword)

  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next, { replace: true })
  }
  const q = keyword.trim().toLowerCase()
  const items = adminProducts.filter((p) =>
    (!status || p.saleStatus === status) &&
    (!category || p.category === category) &&
    (!q || [p.name, p.brand, p.type].some((v) => v.toLowerCase().includes(q))))
  const counts = Object.fromEntries(statuses.map((s) => [s, adminProducts.filter((p) => p.saleStatus === s).length]))

  const changeStatus = (p, next) => {
    const after = setSaleStatus(p.productId, next)
    setVersion((v) => v + 1)
    setNotice(next === 'ON_SALE' && after.saleStatus === 'SOLD_OUT'
      ? `‘${p.name}’은 재고가 없어 판매를 열어도 품절로 표시돼요. 재고를 먼저 채워 주세요.`
      : `‘${p.name}’을 ${saleStatusLabel[after.saleStatus]} 상태로 바꿨어요.`)
  }
  const remove = (p) => {
    if (!window.confirm(`‘${p.name}’을 삭제할까요? 쇼핑 화면과 AI 검색에서 빠지고, 주문 기록은 그대로 남아요.`)) return
    deleteAdminProduct(p.productId)
    setVersion((v) => v + 1)
    setNotice(`‘${p.name}’을 삭제했어요.`)
  }

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="Products" title="상품 관리" desc="상품을 찾고, 판매 상태를 바꾸고, 새 상품을 등록해요.">
        <Link className="btn" to="/admin/products/new">상품 등록</Link>
      </MyHead>

      {notice && <p className="notice" role="status">{notice}</p>}

      <div className="admin-filters">
        <div className="chip-row" role="group" aria-label="판매 상태">
          <button type="button" className="chip" aria-pressed={!status} onClick={() => update({ status: '' })}>
            전체 <span className="chip-count">{adminProducts.length}</span>
          </button>
          {statuses.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => update({ status: s })}>
              {saleStatusLabel[s]} <span className="chip-count">{counts[s]}</span>
            </button>
          ))}
        </div>
        <div className="admin-search">
          <select aria-label="카테고리" value={category} onChange={(e) => update({ category: e.target.value })}>
            <option value="">전체 카테고리</option>
            <option value="clothes">의류</option>
            <option value="furniture">가구</option>
          </select>
          <form role="search" onSubmit={(e) => { e.preventDefault(); update({ keyword: draft.trim() }) }}>
            <input type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="상품명·브랜드·종류" aria-label="검색어" />
            <button type="submit" className="btn secondary">검색</button>
          </form>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="empty"><h2>조건에 맞는 상품이 없어요</h2><p className="muted">상태나 검색어를 바꿔 보세요.</p></div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr><th scope="col">상품</th><th scope="col">카테고리</th><th scope="col">가격</th><th scope="col">재고</th><th scope="col">판매 상태</th><th scope="col">수정일</th><th scope="col"><span className="sr">관리</span></th></tr>
          </thead>
          <tbody>
            {items.map((p) => {
              const stock = totalStock(p)
              const deleted = p.saleStatus === 'DELETED'
              return (
                <tr key={p.productId} className={deleted ? 'is-deleted' : ''}>
                  <td>
                    <div className="admin-product-cell">
                      {p.images[0] ? <img src={p.images[0].url} alt="" /> : <span className="admin-noimg">사진 없음</span>}
                      <div><p className="product-type">{p.brand}</p><p className="admin-product-name">{p.name}</p></div>
                    </div>
                  </td>
                  <td>{categoryLabel[p.category]} · {p.type}</td>
                  <td>{won(Number(p.price))}</td>
                  <td className={stock === 0 ? 'admin-zero' : ''}>{stock}개<span className="muted"> · 옵션 {p.options.length}</span></td>
                  <td>
                    {deleted ? <span className="admin-status is-DELETED">삭제</span> : (
                      <select className={`admin-status-select is-${p.saleStatus}`} value={p.saleStatus} aria-label={`${p.name} 판매 상태`}
                        onChange={(e) => changeStatus(p, e.target.value)}>
                        {statuses.slice(0, 3).map((s) => <option key={s} value={s}>{saleStatusLabel[s]}</option>)}
                      </select>
                    )}
                    {p.manualSoldOut && <p className="admin-hint">직접 품절 처리</p>}
                  </td>
                  <td>{p.updatedAt.replaceAll('-', '. ')}</td>
                  <td className="admin-row-actions">
                    {!deleted && <>
                      <Link className="link" to={`/admin/products/${p.productId}/edit`}>수정</Link>
                      <button type="button" className="link admin-danger" onClick={() => remove(p)}>삭제</button>
                    </>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      <p className="muted admin-foot-note">재고가 모두 0이면 자동으로 품절이 되고, 재고를 채우면 자동 품절만 풀려요. 직접 품절로 바꾼 상품은 직접 풀어야 해요.</p>
    </div>
  )
}
