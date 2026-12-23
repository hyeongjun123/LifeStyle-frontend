import { useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { fetchWishlist } from '../../api/wishApi.js'
import { Empty } from '../../components/common/Empty.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { Pager } from '../../components/common/Pager.jsx'
import { ProductCard } from '../../components/product/ProductCard.jsx'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { sampleWishlist, toggleWish } from '../../wish/wishStore.js'
import { particle } from '../../utils/particle.js'

// U-01 찜 목록 (F-WIS-02·03). 최신순, 품절·판매 중지 상품도 표시. 하트를 누르면 찜 해제.
// API: GET /api/wishlist?page=
export default function WishlistPage() {
  const [params] = useSearchParams()
  const page = /^[1-9]\d{0,5}$/.test(params.get('page') ?? '') ? Number(params.get('page')) : 1
  const [version, setVersion] = useState(0) // 빼거나 되돌리면 늘려서 목록을 다시 불러온다
  const [removed, setRemoved] = useState(null)
  const busy = useRef(false) // 하트를 빠르게 두 번 눌러 뺐다가 다시 찜하는 일을 막는다
  const request = useMemberRequest({ page, version }, fetchWishlist, sampleWishlist)
  const { data, loading } = request
  const linkTo = (n) => ({ search: n > 1 ? `?page=${n}` : '' })

  const change = async (product, nextRemoved) => {
    if (busy.current || loading) return
    busy.current = true
    if (await toggleWish(product)) setRemoved(nextRemoved)
    busy.current = false
    setVersion((v) => v + 1)
  }

  // 마지막 페이지의 상품을 모두 뺐으면 남은 마지막 페이지로 간다
  if (data && !loading && data.items.length === 0 && data.total > 0) return <Navigate to={linkTo(data.totalPages)} replace />

  return (
    <div className="my-sub">
      <MyHead eyebrow="Wishlist" title="찜 목록" desc={data ? `찜한 상품 ${data.total}개 · 최근에 찜한 순서예요.` : undefined} />

      {removed && (
        <p className="notice my-undo" role="status">
          ‘{removed.name}’{particle(removed.name, '을/를')} 찜 목록에서 뺐어요.
          <button type="button" className="link" onClick={() => change(removed, null)}>되돌리기</button>
        </p>
      )}

      {!data ? (
        <LoadState request={request} loading="찜 목록을 불러오는 중이에요…" title="찜 목록을 불러오지 못했어요" />
      ) : data.items.length > 0 ? (
        <>
          <div className="product-grid product-grid--3" aria-busy={loading}>
            {data.items.map((p) => <ProductCard key={p.id} product={p} wished onToggleWish={() => change(p, p)} />)}
          </div>
          <Pager page={page} totalPages={data.totalPages} label="찜 목록 페이지" linkTo={linkTo} />
        </>
      ) : (
        <Empty title="찜한 상품이 없어요" desc="마음에 드는 상품의 하트를 눌러 모아 보세요.">
          <Link className="btn secondary" to="/list/all">상품 보러 가기</Link>
        </Empty>
      )}
    </div>
  )
}
