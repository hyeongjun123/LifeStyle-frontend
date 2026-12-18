import { useEffect, useRef, useState } from 'react'
import { fetchPlacementCatalog } from '../../api/placementApi.js'
import { samplePlacementCatalog } from '../../data/samplePlacement.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { won } from '../../utils/format.js'
import { placeableOption } from '../../utils/placementLayout.js'
import { LoadState } from '../common/LoadState.jsx'

// 방에 함께 놓을 가구 고르기. 가구 배치 목록(GET /api/placements/products)과 같은 가구가 나오고, 종류로 거를 수 있다.
// 규격이 없는 가구는 놓을 수 없어서 누를 수 없게 둔다. 고르면 onPick(상품). Esc나 닫기 버튼으로 닫는다
export function FurniturePicker({ onPick, onClose }) {
  const ref = useRef(null)
  const catalog = useMemberRequest({}, fetchPlacementCatalog, samplePlacementCatalog)
  const [type, setType] = useState('')
  useEffect(() => { ref.current?.showModal() }, [])

  const all = catalog.data ?? []
  const types = [...new Set(all.map((p) => p.type))]
  const products = type ? all.filter((p) => p.type === type) : all

  return (
    <dialog ref={ref} className="fit-dialog pl-picker" aria-labelledby="pl-picker-title" onClose={onClose}>
      <div className="fit-dialog-head">
        <h2 id="pl-picker-title">함께 놓을 가구 고르기</h2>
        <button type="button" className="link" onClick={() => ref.current.close()}>닫기</button>
      </div>
      {!catalog.data && <LoadState request={catalog} loading="가구를 불러오는 중이에요…" title="가구를 불러오지 못했어요" />}
      {catalog.data && (
        <div className="chip-row" role="group" aria-label="가구 종류">
          <button type="button" className="chip" aria-pressed={!type} onClick={() => setType('')}>전체</button>
          {types.map((t) => <button key={t} type="button" className="chip" aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>)}
        </div>
      )}
      <ul className="fit-dialog-grid">
        {products.map((p) => {
          const option = placeableOption(p)
          return (
            <li key={p.id}>
              <button type="button" className="fit-pick pl-picker-item" disabled={!option} onClick={() => onPick(p)}>
                <span className="product-thumb">
                  {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" />}
                  {p.soldOut && <span className="sold-out">품절</span>}
                </span>
                <span className="product-type">{p.brand ? `${p.type} · ${p.brand}` : p.type}</span>
                <span className="product-name">{p.name}</span>
                <span className="product-price">{option ? won(option.price) : '규격 정보가 없어 놓을 수 없어요'}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </dialog>
  )
}
