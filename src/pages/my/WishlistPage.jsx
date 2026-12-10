import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty } from '../../components/common/Empty.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { ProductCard } from '../../components/product/ProductCard.jsx'
import { sampleWishIds } from '../../data/sampleMyPage.js'
import { findSample } from '../../data/sampleProducts.js'

// U-01 찜 목록 (F-WIS-02·03). 최신순, 품절 상품도 표시. 하트를 누르면 찜 해제. API 연결 전 샘플 데이터.
export default function WishlistPage() {
  const [ids, setIds] = useState(sampleWishIds)
  const [removed, setRemoved] = useState(null)
  const products = ids.map(findSample).filter(Boolean)

  const remove = (id) => {
    setIds((prev) => prev.filter((x) => x !== id))
    setRemoved(findSample(id))
  }
  const handleUndo = () => {
    setIds((prev) => [removed.id, ...prev])
    setRemoved(null)
  }

  return (
    <div className="my-sub">
      <MyHead eyebrow="Wishlist" title="찜 목록" desc={`찜한 상품 ${products.length}개 · 최근에 찜한 순서예요.`} />

      {removed && (
        <p className="notice my-undo" role="status">
          ‘{removed.name}’을(를) 찜 목록에서 뺐어요.
          <button type="button" className="link" onClick={handleUndo}>되돌리기</button>
        </p>
      )}

      {products.length > 0 ? (
        <div className="product-grid product-grid--3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} wished onToggleWish={() => remove(p.id)} />
          ))}
        </div>
      ) : (
        <Empty title="찜한 상품이 없어요" desc="마음에 드는 상품의 하트를 눌러 모아 보세요.">
          <Link className="btn secondary" to="/list/all">상품 보러 가기</Link>
        </Empty>
      )}
    </div>
  )
}
