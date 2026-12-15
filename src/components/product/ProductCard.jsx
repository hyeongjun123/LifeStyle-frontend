import { Link } from 'react-router-dom'
import { HeartIcon } from '../common/Icons.jsx'
import { productPath } from '../../data/sampleProducts.js'
import { won } from '../../utils/format.js'

// 상품 카드 (F-PRD-01·03). 대표 이미지, 품절, 브랜드·종류, 평균 평점, 태그, 찜 여부를 보여 준다.
// 찜 버튼은 onToggleWish가 있을 때만 나온다. 비회원 처리는 부모가 한다.
export function ProductCard({ product, to = productPath(product), wished = false, onToggleWish }) {
  const { name, brand, type, price, imageUrl, rating, reviewCount, soldOut, blockedLabel = '품절', tags = [] } = product

  return (
    <article className={`product-card${soldOut ? ' is-sold-out' : ''}`}>
      <Link to={to}>
        <span className="product-thumb">
          <img src={imageUrl} alt="" loading="lazy" />
          {soldOut && <span className="sold-out">{blockedLabel}</span>}
        </span>
        <span className="product-type">
          {brand && <strong className="product-brand">{brand}</strong>}
          {brand && type && <span aria-hidden="true"> · </span>}
          {type}
        </span>
        <span className="product-name">{name}</span>
        <span className="product-price">{won(price)}</span>
      </Link>
      <p className="product-rating">
        {reviewCount > 0
          ? <><span aria-hidden="true">★</span><span className="sr">평균 평점</span> {rating.toFixed(1)} · 리뷰 {reviewCount}</>
          : '아직 리뷰가 없어요'}
      </p>
      {tags.length > 0 && (
        <ul className="product-tags" aria-label="상품 태그">
          {tags.map((tag) => <li key={tag}>#{tag}</li>)}
        </ul>
      )}
      {onToggleWish && (
        <button type="button" className="wish-button" aria-pressed={wished}
          aria-label={wished ? `${name} 찜 해제` : `${name} 찜하기`} onClick={() => onToggleWish(product)}>
          <HeartIcon size={20} filled={wished} />
        </button>
      )}
    </article>
  )
}
