import { Link, useSearchParams } from 'react-router-dom'
import { sampleAccountSummary } from '../data/sampleAccount.js'
import { FITTING_DAILY_LIMIT, fittingProducts, getPhoto } from '../data/sampleFitting.js'
import { subCategories } from '../data/sampleProducts.js'
import { won } from '../utils/format.js'

// C-03 가상 피팅 상품 선택 (F-FIT-02). 피팅용 이미지가 있는 의류만 나온다. 품절도 입어 볼 수 있다.
// 종류 필터는 주소(?type=셔츠)에 남겨서 뒤로 가기로 돌아와도 유지되고, 피팅 화면에도 넘겨서 '다른 옷 고르기'로 돌아올 때 다시 쓴다.
// API: GET /api/fitting/products
const types = subCategories.clothes.map((c) => c.name)

export default function FittingSelectPage() {
  const [params, setParams] = useSearchParams()
  const type = types.includes(params.get('type')) ? params.get('type') : ''
  const products = fittingProducts().filter((p) => !type || p.type === type)
  const pick = (t) => setParams(t ? { type: t } : {}, { replace: true })
  const photo = getPhoto()

  return (
    <div className="cart-page fit-page">
      <header className="cart-head">
        <div>
          <p className="eyebrow">Virtual Fitting</p>
          <h1>가상 피팅</h1>
          <p className="muted">전신 사진 한 장으로 옷을 입은 모습을 미리 볼 수 있어요. 먼저 입어 볼 옷을 골라 주세요.</p>
        </div>
        <p className="fit-quota">오늘 남은 가상 피팅 <strong>{sampleAccountSummary.fittingRemaining}</strong>/{FITTING_DAILY_LIMIT}회</p>
      </header>

      <ol className="fit-flow" aria-label="이용 순서">
        <li className="is-now"><span>1</span>옷 고르기</li>
        <li><span>2</span>전신 사진 올리기</li>
        <li><span>3</span>착용 모습 확인</li>
      </ol>

      {photo && (
        <p className="notice fit-photo-kept">
          <img src={photo.url} alt="" /> 앞에서 고른 사진이 있어요. 다른 옷을 고르면 같은 사진으로 바로 입어 볼 수 있어요.
        </p>
      )}

      <div className="fit-filter">
        <div className="chip-row" role="group" aria-label="옷 종류">
          <button type="button" className="chip" aria-pressed={!type} onClick={() => pick('')}>전체</button>
          {types.map((t) => (
            <button key={t} type="button" className="chip" aria-pressed={type === t} onClick={() => pick(t)}>{t}</button>
          ))}
        </div>
        <p className="muted" role="status">상품 {products.length}개</p>
      </div>

      {products.length === 0 && (
        <div className="empty"><h2>입어 볼 수 있는 {type} 상품이 없어요</h2><p className="muted">다른 종류를 골라 보세요.</p></div>
      )}
      <div className="fit-grid">
        {products.map((p) => (
          <Link key={p.id} to={`/fitting/${p.id}`} state={{ fittingType: type }} className="fit-pick">
            <span className="product-thumb">
              <img src={p.imageUrl} alt="" loading="lazy" />
              {p.soldOut && <span className="sold-out">품절</span>}
            </span>
            <span className="product-type">{p.type} · {p.color}</span>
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
