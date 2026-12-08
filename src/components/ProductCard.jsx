import { Link } from 'react-router-dom'
import { won } from '../utils/format.js'

export default function ProductCard({ product, to = `/products/${product.id}` }) {
  return (
    <article className="catalog-card">
      <Link to={to}>
        <img src={product.imageUrl} alt="" loading="lazy" />
        <strong>{product.name}</strong>
        <span className="catalog-price">{won(product.price)}</span>
        <span className="catalog-tags"><span>{product.type}</span><span>{product.color}</span></span>
      </Link>
    </article>
  )
}
