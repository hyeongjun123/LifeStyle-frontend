import { Fragment, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { changeStock, deleteAdminProduct, fetchAdminProductCounts, fetchAdminProducts, setSaleStatus } from '../../api/adminProductApi.js'
import { useCart } from '../../cart/cartStore.js'
import { ActionNotice } from '../../components/admin/ActionNotice.jsx'
import { StockPanel } from '../../components/admin/StockPanel.jsx'
import { Empty } from '../../components/common/Empty.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { Pager } from '../../components/common/Pager.jsx'
import { categoryLabel, sampleAdminProductCounts, sampleAdminProducts, sampleProductApi, saleStatusLabel } from '../../data/sampleAdmin.js'
import { useAdminAction } from '../../hooks/useAdminAction.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { won } from '../../utils/format.js'
import { pageOf } from '../../utils/pageOf.js'
import { particle } from '../../utils/particle.js'

// M-01 상품 관리 목록 (F-ADM-02 목록 · F-ADM-07 재고 · F-ADM-06 판매 상태·삭제). 판매 중지·삭제 상품도 보인다.
// API: GET /api/admin/products · PATCH /api/admin/products/{id}/status · DELETE /api/admin/products/{id} · 옵션 재고(StockPanel)
// 등록(work.canCreate)·수정(work.canEdit)은 서버와 샘플 모두 된다.
const statuses = Object.keys(saleStatusLabel)
const categories = Object.keys(categoryLabel)
const serverApi = { changeStock, setSaleStatus, deleteAdminProduct, canCreate: true, canEdit: true }
const messages = { PRODUCT_NOT_FOUND: '이미 삭제됐거나 없는 상품이에요. 목록을 새로 불러왔어요.' }

export default function AdminProductsPage() {
  const { state } = useLocation()
  const [params, setParams] = useSearchParams()
  const [version, setVersion] = useState(0) // 바꾼 뒤 올리면 목록을 다시 불러온다
  const [notice, setNotice] = useState(state?.message ?? '') // 등록·수정 화면에서 돌아왔을 때 안내
  const action = useAdminAction(messages)
  const [open, setOpen] = useState(null) // 재고를 펼친 상품 번호
  const work = useCart().source === 'sample' ? sampleProductApi : serverApi
  const status = statuses.includes(params.get('status')) ? params.get('status') : ''
  const category = categories.includes(params.get('category')) ? params.get('category') : ''
  const keyword = params.get('keyword') ?? ''
  const page = pageOf(params)
  const products = useMemberRequest({ status, category, keyword, page, version, v: action.version }, fetchAdminProducts, sampleAdminProducts)
  const counts = useMemberRequest({ category, keyword, version, v: action.version }, fetchAdminProductCounts, sampleAdminProductCounts).data // 지금 조건에서 상태별 개수
  const reload = () => setVersion((v) => v + 1)
  const [draft, setDraft] = useState(keyword)

  const update = (changes) => {
    const next = new URLSearchParams(params)
    next.delete('page') // 조건이 바뀌면 1페이지부터
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next, { replace: true })
  }
  const pageLink = (n) => { const next = new URLSearchParams(params); next.set('page', n); return { search: `?${next}` } }

  const changeStatus = (p, next) => {
    setNotice('')
    action.run(() => work.setSaleStatus(p.productId, next), (after) => (next === 'ON_SALE' && after.saleStatus === 'SOLD_OUT'
      ? `‘${p.name}’${particle(p.name, '은/는')} 재고가 없어 판매를 열어도 품절로 표시돼요. 재고를 먼저 채워 주세요.`
      : `‘${p.name}’${particle(p.name, '을/를')} ${saleStatusLabel[after.saleStatus]} 상태로 바꿨어요.${next === 'STOPPED' ? ' 상품 목록과 AI 검색에서 빠져요.' : ''}`))
  }
  const remove = (p) => {
    if (!window.confirm(`‘${p.name}’${particle(p.name, '을/를')} 삭제할까요? 쇼핑 화면과 AI 검색에서 빠지고, 주문 기록은 그대로 남아요. 되돌릴 수 없어요.`)) return
    setNotice('')
    action.run(() => work.deleteAdminProduct(p.productId), `‘${p.name}’${particle(p.name, '을/를')} 삭제했어요.`)
  }

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="Products" title="상품 관리" desc="상품을 찾고, 판매 상태와 옵션별 재고를 바꾸고, 새 상품을 등록해요.">
        {work.canCreate && <Link className="btn" to="/admin/products/new">상품 등록</Link>}
      </MyHead>

      {notice && <p className="notice" role="status">{notice}</p>}
      <ActionNotice notice={action.notice} />

      <div className="admin-filters">
        <div className="chip-row" role="group" aria-label="판매 상태">
          <button type="button" className="chip" aria-pressed={!status} onClick={() => update({ status: '' })}>
            전체 {counts && <span className="chip-count">{Object.values(counts).reduce((sum, n) => sum + n, 0)}</span>}
          </button>
          {statuses.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => update({ status: s })}>
              {saleStatusLabel[s]} {counts && <span className="chip-count">{counts[s]}</span>}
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
            <input type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="상품명·브랜드·태그·종류" aria-label="검색어" />
            <button type="submit" className="btn secondary">검색</button>
          </form>
        </div>
      </div>

      {!products.data ? (
        <LoadState request={products} loading="상품을 불러오는 중이에요…" title="상품을 불러오지 못했어요" />
      ) : products.data.items.length === 0 ? (
        <Empty title="조건에 맞는 상품이 없어요" desc="상태나 검색어를 바꿔 보세요." />
      ) : (
        <div aria-busy={products.loading}>
          <table className="admin-table">
            <thead>
              <tr><th scope="col">상품</th><th scope="col">카테고리</th><th scope="col">가격</th><th scope="col">재고</th><th scope="col">판매 상태</th><th scope="col">수정일</th><th scope="col"><span className="sr">관리</span></th></tr>
            </thead>
            <tbody>
              {products.data.items.map((p) => {
                const deleted = p.saleStatus === 'DELETED'
                const opened = open === p.productId
                return (
                  <Fragment key={p.productId}>
                    <tr className={deleted ? 'is-deleted' : ''}>
                      <td>
                        <div className="admin-product-cell">
                          {p.imageUrl ? <img src={p.imageUrl} alt="" /> : <span className="admin-noimg">사진 없음</span>}
                          <div><p className="product-type">{p.brand}</p><p className="admin-product-name">{p.name}</p></div>
                        </div>
                      </td>
                      <td>{p.group} · {p.type}</td>
                      <td>{won(p.price)}</td>
                      <td className={p.stock === 0 ? 'admin-zero' : ''}>
                        {p.stock}개<span className="muted"> · 옵션 {p.optionCount}</span>
                        {p.soldOutCount > 0 && p.soldOutCount < p.optionCount && <p className="admin-hint">품절 옵션 {p.soldOutCount}개</p>}
                      </td>
                      <td>
                        {deleted ? <span className={`admin-status is-${p.saleStatus}`}>{saleStatusLabel[p.saleStatus]}</span> : (
                          <select className={`admin-status-select is-${p.saleStatus}`} value={p.saleStatus} aria-label={`${p.name} 판매 상태`}
                            onChange={(e) => changeStatus(p, e.target.value)}>
                            {statuses.slice(0, 3).map((s) => <option key={s} value={s}>{saleStatusLabel[s]}</option>)}
                          </select>
                        )}
                      </td>
                      <td>{p.updatedAt.replaceAll('-', '. ')}</td>
                      <td className="admin-row-actions">
                        {!deleted && <button type="button" className="link" aria-expanded={opened} onClick={() => setOpen(opened ? null : p.productId)}>재고</button>}
                        {!deleted && work.canEdit && <Link className="link" to={`/admin/products/${p.productId}/edit`}>수정</Link>}
                        {!deleted && <button type="button" className="link admin-danger" onClick={() => remove(p)}>삭제</button>}
                      </td>
                    </tr>
                    {opened && (
                      <tr className="admin-stock-row">
                        <td colSpan={7} aria-label={`${p.name} 옵션별 재고`}>
                          <StockPanel product={p} save={work.changeStock} onChanged={reload} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
          <Pager page={page} totalPages={products.data.totalPages} label="상품 목록 페이지" linkTo={pageLink} />
        </div>
      )}
      <p className="muted admin-foot-note">‘재고’를 누르면 옵션별 재고를 고칠 수 있어요. 살 수 있는 옵션이 모두 떨어지면 자동으로 품절이 되고, 다시 채우면 판매 중으로 돌아와요.</p>
    </div>
  )
}
