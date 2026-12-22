import { Link } from 'react-router-dom'
import { HeartIcon } from '../common/Icons.jsx'
import { productPath } from '../../data/sampleProducts.js'
import { won } from '../../utils/format.js'

export function AiCard({ item, wished, onToggleWish, onPick }) {
  const { product: p, reason } = item
  return (
    <article className="ai-card">
      <Link to={productPath(p)} className="ai-card-thumb"><img src={p.imageUrl} alt="" loading="lazy" /></Link>
      <div className="ai-card-body">
        <p className="product-type">{p.type}</p>
        <h3><Link to={productPath(p)}>{p.name}</Link></h3>
        <p className="ai-card-price">{won(p.price)}
          <span className="product-rating">{p.reviewCount > 0 ? <> · <span aria-hidden="true">★</span><span className="sr">평균 평점</span> {p.rating.toFixed(1)} ({p.reviewCount})</> : ' · 리뷰 없음'}</span>
        </p>
        {reason && <div className="ai-reason"><span className="ai-reason-label">추천 이유</span><p>{reason}</p></div>}
        <div className="ai-card-actions">
          <button type="button" className="btn secondary" onClick={() => onPick(p, 'cart')}>장바구니 담기</button>
          <button type="button" className="btn" onClick={() => onPick(p, 'buy')}>바로 구매</button>
        </div>
      </div>
      <button type="button" className="wish-button" aria-pressed={wished}
        aria-label={wished ? `${p.name} 찜 해제` : `${p.name} 찜하기`} onClick={() => onToggleWish(p)}>
        <HeartIcon size={20} filled={wished} />
      </button>
    </article>
  )
}
