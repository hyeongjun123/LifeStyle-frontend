import { slotOf } from '../../data/fittingSlots.js'
import { materialText, won } from '../../utils/format.js'
import { colorsOf } from '../../utils/productOptions.js'

// 왼쪽 목록의 옷 한 벌 (요약). 자세한 정보는 아래 상세 정보 표에 모두 나온다.
export function OutfitItem({ product, onColor, onSwap, onRemove }) {
  const colors = colorsOf(product.options)
  return (
    <li className="fit-item">
      <img src={product.imageUrl} alt="" />
      <div className="fit-item-text">
        <span className="product-type">{slotOf(product.type).label} · {product.brand}</span>
        <strong>{product.name}</strong>
        <span className="fit-item-spec">{product.color} · {materialText(product)}</span>
        {onColor && colors.length > 1 && (
          <label className="fit-item-color">입어 볼 색상
            <select value={product.wearColor} onChange={(e) => onColor(e.target.value)}>
              {colors.map((c) => <option key={c.name} value={c.name}>{c.name}{c.soldOut ? ' (품절)' : ''}</option>)}
            </select>
          </label>
        )}
        <span className="fit-item-price">{won(product.price)}{product.soldOut && <em className="fit-sold"> 품절</em>}</span>
      </div>
      {onSwap && (
        <div className="fit-item-actions">
          <button type="button" className="link" aria-label={`${product.name} 바꾸기`} onClick={onSwap}>바꾸기</button>
          {onRemove && <button type="button" className="link" aria-label={`${product.name} 빼기`} onClick={onRemove}>빼기</button>}
        </div>
      )}
    </li>
  )
}
