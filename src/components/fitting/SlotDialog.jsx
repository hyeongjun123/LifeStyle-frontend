import { useEffect, useRef, useState } from 'react'
import { fetchFittingCatalog } from '../../api/fittingApi.js'
import { sampleCatalog } from '../../data/sampleFitting.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { won } from '../../utils/format.js'

// 피팅 화면을 떠나지 않고 한 종류의 옷을 고르는 창. 옷을 누르면 바로 더하거나 바꾼다.
export function SlotDialog({ slot, current, hasResult, onPick, onClose }) {
  const ref = useRef(null)
  const [type, setType] = useState('')
  const catalog = useMemberRequest({}, fetchFittingCatalog, sampleCatalog)
  const products = (catalog.data ?? []).filter((p) => (type ? p.type === type : slot.types.includes(p.type)))
  useEffect(() => { ref.current?.showModal() }, [])

  return (
    <dialog ref={ref} className="fit-dialog" aria-labelledby="fit-dialog-title" onClose={onClose}>
      <div className="fit-dialog-head">
        <h2 id="fit-dialog-title">{slot.label} {current ? '바꾸기' : '추가'}</h2>
        <button type="button" className="link" onClick={() => ref.current.close()}>닫기</button>
      </div>
      {hasResult && <p className="notice">옷을 고르면 지금 결과는 사라져요. 같은 사진으로 다시 입어 보면 횟수를 1회 더 써요.</p>}
      {slot.types.length > 1 && (
        <div className="chip-row" role="group" aria-label={`${slot.label} 세부 종류`}>
          <button type="button" className="chip" aria-pressed={!type} onClick={() => setType('')}>전체</button>
          {slot.types.map((t) => <button key={t} type="button" className="chip" aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>)}
        </div>
      )}
      <div className="fit-dialog-grid">
        {products.map((p) => {
          const now = p.id === current?.id
          return (
            <button key={p.id} type="button" className="fit-pick" disabled={now} onClick={() => onPick(p)}>
              <span className="product-thumb">
                <img src={p.imageUrl} alt="" loading="lazy" />
                {p.soldOut && <span className="sold-out">품절</span>}
              </span>
              <span className="product-type">{p.color ? `${p.type} · ${p.color}` : p.type}</span>
              <span className="product-name">{p.name}</span>
              <span className="product-price">{won(p.price)}</span>
              {now && <span className="fit-pick-cta">지금 고른 옷</span>}
            </button>
          )
        })}
      </div>
      {!catalog.data && <p className="muted" role="status">{catalog.loading ? '불러오는 중이에요…' : '옷 목록을 불러오지 못했어요. 창을 닫고 다시 열어 주세요.'}</p>}
      {catalog.data && products.length === 0 && <p className="muted">입어 볼 수 있는 {type || slot.label} 상품이 없어요.</p>}
    </dialog>
  )
}
