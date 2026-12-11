import { Link } from 'react-router-dom'
import { useWish } from '../../hooks/useWish.js'
import { ProductCard } from '../product/ProductCard.jsx'

export function ProductSection({ id, eyebrow, title, moreTo, moreLabel, products }) {
  const { isWished, toggleWish } = useWish()
  if (products.length === 0) return null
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
        {products.map((p) => <ProductCard key={p.id} product={p} wished={isWished(p)} onToggleWish={toggleWish} />)}
      </div>
    </section>
  )
}
