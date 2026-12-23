import { useState } from 'react'
import { fetchStockOptions } from '../../api/adminProductApi.js'
import { saleStatusLabel, sampleStockOptions } from '../../data/sampleAdmin.js'
import { useAdminAction } from '../../hooks/useAdminAction.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { won } from '../../utils/format.js'
import { MAX_STOCK, stockError } from '../../utils/stockRules.js'
import { particle } from '../../utils/particle.js'
import { LoadState } from '../common/LoadState.jsx'
import { ActionNotice } from './ActionNotice.jsx'

const messages = { STOCK_CHANGED: '그사이 주문으로 재고가 바뀌었어요. 바뀐 재고를 보고 다시 입력해 주세요.' }
const optionStatusLabel = { ON_SALE: '판매 중', SOLD_OUT: '품절', STOPPED: '판매 중지' }

/**
 * M-01 옵션별 재고 (F-ADM-07). 옵션마다 고쳐서 저장한다.
 * 보던 재고를 함께 보내서, 그사이 주문으로 재고가 바뀌었으면 덮어쓰지 않고 새 재고를 다시 보여 준다.
 */
export function StockPanel({ product, save, onChanged }) {
  const { version, notice, run } = useAdminAction(messages)
  const request = useMemberRequest({ productId: product.productId, version }, fetchStockOptions, sampleStockOptions)
  const [drafts, setDrafts] = useState({}) // 옵션 번호 → 입력 중인 재고 (고치지 않은 옵션은 없다)
  const [errors, setErrors] = useState({})
  const options = request.data

  const forget = (optionId) => {
    const without = (map) => Object.fromEntries(Object.entries(map).filter(([key]) => key !== String(optionId)))
    setDrafts(without)
    setErrors(without)
  }
  const handleSave = async (o) => {
    const text = drafts[o.optionId]
    const error = stockError(text)
    if (error) { setErrors({ ...errors, [o.optionId]: error }); return }
    await run(() => save(o.optionId, Number(text), o.stock), (r) => `‘${o.name}’ 재고를 ${r.stock}개로 바꿨어요.`
      + (r.productStatus !== product.saleStatus ? ` 상품은 ‘${saleStatusLabel[r.productStatus]}’${particle(saleStatusLabel[r.productStatus], '으로/로')} 바뀌었어요.` : ''))
    forget(o.optionId) // 성공하면 저장된 값을, 재고가 바뀌어 실패하면 새 재고를 보여 준다
    onChanged() // 목록의 재고 합계와 판매 상태도 새로
  }

  if (!options) return <LoadState request={request} loading="옵션을 불러오는 중이에요…" title="옵션을 불러오지 못했어요" />
  return (
    <div className="admin-stock" aria-busy={request.loading}>
      <ActionNotice notice={notice} />
      {!options.length ? <p className="muted">옵션이 없어요.</p> : (
        <table className="admin-table admin-mini-table">
          <thead><tr><th scope="col">옵션</th><th scope="col">가격</th><th scope="col">상태</th><th scope="col">재고</th><th scope="col"><span className="sr">저장</span></th></tr></thead>
          <tbody>
            {options.map((o) => {
              const draft = drafts[o.optionId]
              const changed = draft !== undefined && draft.trim() !== String(o.stock)
              return (
                <tr key={o.optionId}>
                  <td>{o.name}</td>
                  <td>{won(o.price)}</td>
                  <td className={o.status === 'ON_SALE' ? '' : 'admin-zero'}>{optionStatusLabel[o.status]}</td>
                  <td className="admin-wrap">
                    <input type="number" min="0" max={MAX_STOCK} step="1" value={draft ?? o.stock} aria-label={`${o.name} 재고`} aria-invalid={Boolean(errors[o.optionId])}
                      onChange={(e) => { setDrafts({ ...drafts, [o.optionId]: e.target.value }); setErrors({ ...errors, [o.optionId]: null }) }}
                      onKeyDown={(e) => { if (e.key === 'Enter' && changed) handleSave(o) }} />
                    {errors[o.optionId] && <p className="field-error" role="alert">{errors[o.optionId]}</p>}
                  </td>
                  <td><button type="button" className="btn secondary" disabled={!changed} onClick={() => handleSave(o)}>저장</button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      <p className="field-hint">0으로 저장하면 그 옵션은 품절이 되고, 살 수 있는 옵션이 모두 떨어지면 상품도 품절이 돼요. 다시 채우면 판매 중으로 돌아와요. 판매 중지한 옵션과 상품은 그대로예요.</p>
    </div>
  )
}
