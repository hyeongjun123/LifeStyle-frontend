import { Link } from 'react-router-dom'
import { ProductCard } from '../product/ProductCard.jsx'
import { findSample } from '../../data/sampleProducts.js'

export function ProductSection({ id, eyebrow, title, moreTo, moreLabel, ids, wished, isMember, onToggleWish }) {
  return (
    <section aria-labelledby={id}>
      <div className="section-head">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={id} className="section-title">{title}</h2>
        </div>
        <Link className="more" to={moreTo}>{moreLabel} →</Link>
      </div>
      <div className="product-grid">
        {ids.map(findSample).filter((p) => p && !p.hidden).map((p) => (
          <ProductCard key={p.id} product={p} wished={isMember && wished.has(p.id)} onToggleWish={onToggleWish} />
        ))}
      </div>
    </section>
  )
}
