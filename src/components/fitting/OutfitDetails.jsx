import { Link } from 'react-router-dom'
import { MeasureTable } from './MeasureTable.jsx'
import { slotOf } from '../../data/fittingSlots.js'
import { productPath } from '../../data/sampleProducts.js'
import { materialText, won } from '../../utils/format.js'
import { sizesOf } from '../../utils/productOptions.js'

// 상세 정보 표의 줄. 비교할 항목을 늘릴 때는 여기에 한 줄을 추가한다.
const detailRows = [
  ['가격', (p) => <><strong>{won(p.price)}</strong>{p.soldOut && <em className="fit-sold"> 품절</em>}</>],
  ['설명', (p) => p.description],
  ['색상', (p) => p.color],
  ['소재', materialText],
  ['사이즈', (p) => sizesOf(p.options).map((size) => (p.options.every((o) => o.size !== size || o.stock === 0) ? `${size}(품절)` : size)).join(' · ')],
  ['실측', (p) => <MeasureTable measures={p.measures} />, 'cm, 단면'],
  ['태그', (p) => (p.tags?.length ? <ul className="product-tags">{p.tags.map((t) => <li key={t}>#{t}</li>)}</ul> : '-')],
]

// 고른 옷 전부의 상세 정보를 나란히 놓고 비교한다. 한 칸은 최대 384px이라 한두 벌일 때도 옆으로 늘어나지 않는다.
// 옷이 많아 폭이 모자라면 표 안에서 옆으로 넘긴다.
export function OutfitDetails({ products, sectionRef }) {
  return (
    <section ref={sectionRef} className="fit-details" aria-labelledby="fit-details-title">
      <h2 id="fit-details-title">{products.length > 1 ? `상세 정보 비교 (${products.length}벌)` : '상세 정보'}</h2>
      <div className="fit-details-scroll" style={{ maxWidth: 92 + products.length * 384 }} tabIndex={0} role="region" aria-labelledby="fit-details-title">
        <table className="fit-details-table" style={{ minWidth: 90 + products.length * 330 }}>
          <thead>
            <tr>
              <td />
              {products.map((p) => (
                <th key={p.id} scope="col">
                  <Link to={productPath(p)}>
                    <img src={p.imageUrl} alt="" />
                    <span><small>{[...new Set([slotOf(p.type).label, p.type, p.brand])].join(' · ')}</small>{p.name}<em>상품 페이지 보기 →</em></span>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {detailRows.map(([label, render, unit]) => (
              <tr key={label}>
                <th scope="row">{label}{unit && <small>{unit}</small>}</th>
                {products.map((p) => <td key={p.id}>{render(p)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
