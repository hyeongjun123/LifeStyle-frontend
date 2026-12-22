import { Link, useSearchParams } from 'react-router-dom'
import { fittingSlots } from '../../data/fittingSlots.js'
import { fetchFittingCatalog } from '../../api/fittingApi.js'
import { LoadState } from '../../components/common/LoadState.jsx'
import { FittingQuota } from '../../components/fitting/FittingQuota.jsx'
import { getPhoto, sampleCatalog } from '../../data/sampleFitting.js'
import { useFittingWork } from '../../hooks/useFittingWork.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { won } from '../../utils/format.js'

// C-03 가상 피팅 상품 선택 (F-FIT-02). 피팅용 이미지가 있는 의류만 나온다. 품절도 입어 볼 수 있다.
// 옷 하나를 고르면 바로 피팅 화면으로 간다. 다른 종류의 옷은 피팅 화면에서 더한다.
// 종류 필터는 주소(?type=셔츠)에 남겨서 새로고침·뒤로 가기로 돌아와도 유지된다.
// API: GET /api/fittings/products (피팅 이미지가 있는 판매 중·품절 의류 전체, api/fittingApi.js)
export default function FittingSelectPage() {
  usePageTitle('가상 피팅')
  const [params, setParams] = useSearchParams()
  const wanted = params.get('type')
  const slot = fittingSlots.find((s) => s.label === wanted || s.types.includes(wanted)) ?? null
  const type = slot ? wanted : ''
  const catalog = useMemberRequest({}, fetchFittingCatalog, sampleCatalog)
  const remaining = useFittingWork().remaining()
  const products = (catalog.data ?? []).filter((p) => !slot || (type === slot.label ? slot.types.includes(p.type) : p.type === type))
  const photo = getPhoto()
  const pick = (t) => setParams(t ? { type: t } : {}, { replace: true, preventScrollReset: true })

  return (
    <div className="cart-page fit-page">
      <header className="cart-head">
        <div>
          <p className="eyebrow">Virtual Fitting</p>
          <h1>가상 피팅</h1>
          <p className="muted">입어 볼 옷을 하나 골라 주세요. 함께 입을 다른 옷은 다음 화면에서 더할 수 있어요.</p>
        </div>
        <FittingQuota remaining={remaining} />
      </header>

      <ol className="fit-flow" aria-label="이용 순서">
        <li className="is-now"><span>1</span>옷 고르기</li>
        <li><span>2</span>전신 사진 올리기</li>
        <li><span>3</span>착용 모습 확인</li>
      </ol>

      {photo && (
        <p className="notice fit-photo-kept">
          <img src={photo.url} alt="" /> 앞에서 고른 사진이 있어요. 옷을 고르면 같은 사진으로 바로 입어 볼 수 있어요.
        </p>
      )}

      <div className="fit-filter">
        <div className="fit-filter-rows">
          <div className="chip-row" role="group" aria-label="옷 종류">
            <button type="button" className="chip" aria-pressed={!slot} onClick={() => pick('')}>전체</button>
            {fittingSlots.map((s) => (
              <button key={s.key} type="button" className="chip" aria-pressed={slot === s} onClick={() => pick(s.label)}>{s.label}</button>
            ))}
          </div>
          {slot && slot.types.length > 1 && (
            <div className="chip-row fit-subtypes" role="group" aria-label={`${slot.label} 세부 종류`}>
              <button type="button" className="chip" aria-pressed={type === slot.label} onClick={() => pick(slot.label)}>{slot.label} 전체</button>
              {slot.types.map((t) => (
                <button key={t} type="button" className="chip" aria-pressed={type === t} onClick={() => pick(t)}>{t}</button>
              ))}
            </div>
          )}
        </div>
        {catalog.data && <p className="muted" role="status">상품 {products.length}개</p>}
      </div>

      {!catalog.data && <LoadState request={catalog} loading="입어 볼 옷을 불러오는 중이에요…" title="입어 볼 옷을 불러오지 못했어요" />}
      {catalog.data && products.length === 0 && (
        <div className="empty"><h2>입어 볼 수 있는 {type} 상품이 없어요</h2><p className="muted">다른 종류를 골라 보세요.</p></div>
      )}
      <div className="fit-grid">
        {products.map((p) => (
          <Link key={p.id} className="fit-pick" to={`/fitting/${p.id}`} state={{ fittingType: type }}>
            <span className="product-thumb">
              <img src={p.imageUrl} alt="" loading="lazy" />
              {p.soldOut && <span className="sold-out">품절</span>}
            </span>
            <span className="product-type">{p.color ? `${p.type} · ${p.color}` : p.type}</span>
            <span className="product-name">{p.name}</span>
            <span className="product-price">{won(p.price)}</span>
            <span className="fit-pick-cta">입어 보기 →</span>
          </Link>
        ))}
      </div>
      <p className="muted fit-foot-note">피팅용 이미지가 준비된 상품만 보여요. 품절 상품도 입어 볼 수 있지만 구매는 할 수 없어요.</p>
    </div>
  )
}
