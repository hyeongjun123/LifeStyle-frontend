import { Link, useParams } from 'react-router-dom'
import { Empty } from '../../components/common/Empty.jsx'
import { ProductList } from '../../components/product/ProductList.jsx'
import { categoryName } from '../../data/sampleProducts.js'

// C-01 의류 목록 / F-01 가구 목록 / S-02 검색 결과 (F-PRD-03 목록 · 04 검색 · 05 필터 · 06 정렬, F-WIS-01·03 찜).
// 조건은 모두 주소(쿼리스트링)에 담아 뒤로 가기·새로고침에도 유지한다. API: GET /api/products, /api/categories
// 목록 API가 종류·색상을 하나씩만 받으므로 하나만 고를 수 있다. 찜은 아직 샘플이다.
export default function ProductListPage() {
  const { category = 'all' } = useParams()
  if (!categoryName[category]) {
    return (
      <div className="cart-page">
        <Empty title="없는 카테고리예요" desc="의류 또는 가구에서 상품을 찾아보세요.">
          <Link className="btn secondary" to="/list/all">전체 상품 보기</Link>
        </Empty>
      </div>
    )
  }

  return <ProductList category={category} />
}
