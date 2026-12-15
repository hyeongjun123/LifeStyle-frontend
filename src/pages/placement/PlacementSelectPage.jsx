import { Link, useSearchParams } from 'react-router-dom'
import { fetchPlacementCatalog } from '../../api/placementApi.js'
import { LoadState } from '../../components/common/LoadState.jsx'
import { PlacementFlow } from '../../components/placement/PlacementFlow.jsx'
import { samplePlacementCatalog } from '../../data/samplePlacement.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { won } from '../../utils/format.js'

// F-03 가구 배치 상품 선택 (F-FUR-03). 배치용 이미지가 준비된 가구만 나온다. 품절도 배치해 볼 수 있다.
// 가구를 고르면 배치 화면으로 가고, 옵션(색상·규격)은 그 화면에서 고른다.
// 종류 필터는 주소(?type=소파)에 남겨서 새로고침·뒤로 가기로 돌아와도 유지된다.
// API: GET /api/placements/products (옵션 한 줄씩 → 상품별로 묶어서 쓴다)
export default function PlacementSelectPage() {
  usePageTitle('가구 배치')
  const [params, setParams] = useSearchParams()
  const catalog = useMemberRequest({}, fetchPlacementCatalog, samplePlacementCatalog)
  const all = catalog.data ?? []
  const types = [...new Set(all.map((p) => p.type))]
  const wanted = params.get('type')
  const type = types.includes(wanted) ? wanted : ''
  const products = type ? all.filter((p) => p.type === type) : all
  const pick = (t) => setParams(t ? { type: t } : {}, { replace: true, preventScrollReset: true })

  return (
    <div className="cart-page fit-page">
      <header className="cart-head">
        <div>
          <p className="eyebrow">Furniture Placement</p>
          <h1>가구 배치</h1>
          <p className="muted">내 방에 놓아 볼 가구를 골라 주세요. 방 크기를 넣으면 들어가는지 먼저 알려 드려요.</p>
        </div>
      </header>

      <PlacementFlow step={1} />

      {catalog.data && all.length > 0 && (
        <div className="fit-filter">
          <div className="chip-row" role="group" aria-label="가구 종류">
            <button type="button" className="chip" aria-pressed={!type} onClick={() => pick('')}>전체</button>
            {types.map((t) => <button key={t} type="button" className="chip" aria-pressed={type === t} onClick={() => pick(t)}>{t}</button>)}
          </div>
          <p className="muted" role="status">상품 {products.length}개</p>
        </div>
      )}

      {!catalog.data && <LoadState request={catalog} loading="배치해 볼 가구를 불러오는 중이에요…" title="배치해 볼 가구를 불러오지 못했어요" />}
      {catalog.data && all.length === 0 && (
        <div className="empty">
          <h2>배치해 볼 수 있는 가구가 아직 없어요</h2>
          <p className="muted">배치용 이미지가 준비된 가구부터 차례로 열려요.</p>
        </div>
      )}
      <div className="fit-grid">
        {products.map((p) => (
          <Link key={p.id} className="fit-pick" to={`/placement/${p.id}`}>
            <span className="product-thumb">
              {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" />}
              {p.soldOut && <span className="sold-out">품절</span>}
            </span>
            <span className="product-type">{p.brand ? `${p.type} · ${p.brand}` : p.type}</span>
            <span className="product-name">{p.name}</span>
            <span className="product-price">{p.options.length > 1 ? `${won(p.price)}~` : won(p.price)}</span>
            <span className="fit-pick-cta">내 방에 놓아 보기 →</span>
          </Link>
        ))}
      </div>
      {all.length > 0 && <p className="muted fit-foot-note">배치용 이미지가 준비된 가구만 보여요. 품절 가구도 놓아 볼 수 있지만 구매는 할 수 없어요.</p>}
    </div>
  )
}
