import { ProductSection } from './ProductSection.jsx'
import { fetchMain } from '../../api/productApi.js'
import { sampleMain } from '../../data/sampleMain.js'
import { useRequest } from '../../hooks/useRequest.js'

const query = {}

// 메인의 신상품·인기 상품 (F-PRD-01). 인기 상품은 서버가 찜 수와 평점으로 고른다.
export function HomeProducts({ wished, onToggleWish }) {
  const { data, error, offline, retry } = useRequest(query, fetchMain, sampleMain)

  if (error) {
    return (
      <div className="empty">
        <h2>상품을 불러오지 못했어요</h2>
        <p className="muted">잠시 후 다시 시도해 주세요.</p>
        <button type="button" className="btn secondary" onClick={retry}>다시 시도</button>
      </div>
    )
  }
  if (!data) return <p className="muted home-products-loading" role="status">상품을 불러오는 중이에요…</p>
  return (
    <>
      {offline && <p className="notice">백엔드가 꺼져 있어서 샘플 상품을 보여 드려요. (개발할 때만 보이는 안내)</p>}
      <ProductSection id="new-title" eyebrow="New Arrivals" title="새로 들어온 상품" products={data.newProducts}
        moreTo="/list/all" moreLabel="신상품 전체 보기" wished={wished} onToggleWish={onToggleWish} />
      <ProductSection id="best-title" eyebrow="Best" title="많이 찾는 상품" products={data.popularProducts}
        moreTo="/list/all?sort=rating" moreLabel="평점 높은 상품 보기" wished={wished} onToggleWish={onToggleWish} />
    </>
  )
}
