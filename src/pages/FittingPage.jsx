import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Empty } from '../components/ui.jsx'
import { sampleAccountSummary } from '../data/sampleAccount.js'
import { FITTING_MAX_ITEMS, fittingSlots, outfitText, parseOutfit, slotOf } from '../data/fittingSlots.js'
import { addSampleItem } from '../data/sampleCart.js'
import {
  checkPhoto, FITTING_DAILY_LIMIT, FITTING_TIMEOUT_SEC, fittingErrors, fittingProducts, fittingResult, fittingStatus, getPhoto, POLL_MS, requestFitting, setPhoto,
} from '../data/sampleFitting.js'
import { productPath } from '../data/sampleProducts.js'
import { won } from '../utils/format.js'

// C-03 피팅 요청 → C-04 피팅 결과 (F-FIT-01 사진 · 04 요청 · 06 상태 · 07 결과 비교 · 08 구매 · 09 오류).
// 한 벌로 시작하고, 왼쪽 목록에서 다른 종류의 옷을 더하거나 바꿔 한 번에 입어 본다 (주소에는 상품 id를 쉼표로 잇는다).
// 왼쪽에는 고른 옷의 상세 정보를 함께 보여 준다.
// 사진은 브라우저에만 두고 요청할 때 함께 보낸다. 결과는 한 번만 받으므로 새로고침하면 다시 요청해야 한다.
const guide = [
  '머리부터 발끝까지 전신이 나온 정면 사진',
  '한 사람만, 팔이 몸을 가리지 않게',
  '밝고 단순한 배경, 몸에 붙는 옷이면 더 정확해요',
]
const statusText = { PENDING: '요청을 받았어요. 순서를 기다리고 있어요', PROCESSING: '착용 이미지를 만들고 있어요' }

function Progress({ requestKey, onDone }) {
  const [status, setStatus] = useState('PENDING')
  const [elapsed, setElapsed] = useState(0)
  const done = useRef(onDone)

  useEffect(() => { done.current = onDone })
  useEffect(() => {
    const started = Date.now()
    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000)
    const poll = setInterval(async () => {
      const s = await fittingStatus(requestKey)
      setStatus(s.status)
      if (s.status === 'COMPLETED' || s.status === 'FAILED') { clearInterval(poll); clearInterval(tick); done.current(s) }
    }, POLL_MS)
    return () => { clearInterval(poll); clearInterval(tick) }
  }, [requestKey])

  return (
    <div className="fit-progress" role="status">
      <span className="ai-spinner" aria-hidden="true" />
      <div>
        <p className="fit-progress-title">{statusText[status] ?? '마무리하고 있어요'}</p>
        <p className="muted">{elapsed}초 지났어요 · 보통 30초 안팎, 최대 {FITTING_TIMEOUT_SEC}초까지 걸려요. 이 화면을 떠나지 말아 주세요.</p>
      </div>
    </div>
  )
}

// 고른 옷 한 벌. 이름을 누르면 설명·소재·재고·실측·태그가 펼쳐진다.
function OutfitItem({ product, open, onToggle, onSwap, onRemove }) {
  const id = `fit-info-${product.id}`
  return (
    <li className="fit-item">
      <div className="fit-item-head">
        <button type="button" className="fit-item-toggle" aria-expanded={open} aria-controls={id} onClick={onToggle}>
          <img src={product.imageUrl} alt="" />
          <span>
            <span className="product-type">{slotOf(product.type).label} · {product.brand}</span>
            <strong>{product.name}</strong>
            <span className="fit-item-price">{won(product.price)}{product.soldOut && <em className="fit-sold"> 품절</em>}</span>
          </span>
          <span className="fit-item-arrow" aria-hidden="true">{open ? '−' : '+'}</span>
        </button>
        {onSwap && (
          <div className="fit-item-actions">
            <button type="button" className="link" aria-label={`${product.name} 바꾸기`} onClick={onSwap}>바꾸기</button>
            {onRemove && <button type="button" className="link" aria-label={`${product.name} 빼기`} onClick={onRemove}>빼기</button>}
          </div>
        )}
      </div>
      {open && (
        <div id={id} className="fit-info">
          <p>{product.description}</p>
          <dl>
            <div><dt>종류</dt><dd>{product.type}</dd></div>
            <div><dt>색상</dt><dd>{product.color}</dd></div>
            <div><dt>소재</dt><dd>{product.materials.map(([n, ratio]) => (ratio ? `${n} ${ratio}%` : n)).join(', ')}</dd></div>
            <div><dt>사이즈</dt><dd>{product.options.map((o) => (o.stock === 0 ? `${o.size}(품절)` : o.size)).join(' · ')}</dd></div>
            <div><dt>평점</dt><dd>{product.reviewCount > 0 ? `★ ${product.rating.toFixed(1)} · 리뷰 ${product.reviewCount}개` : '아직 리뷰가 없어요'}</dd></div>
          </dl>
          {product.measures?.length > 0 && (
            <table className="pd-table">
              <caption>사이즈별 실측 (cm, 단면 기준)</caption>
              <thead><tr><th scope="col">사이즈</th>{product.measures[0].items.map(([k]) => <th key={k} scope="col">{k}</th>)}</tr></thead>
              <tbody>{product.measures.map((m) => <tr key={m.size}><th scope="row">{m.size}</th>{m.items.map(([k, v]) => <td key={k}>{v}</td>)}</tr>)}</tbody>
            </table>
          )}
          {product.tags?.length > 0 && <ul className="product-tags" aria-label="상품 태그">{product.tags.map((t) => <li key={t}>#{t}</li>)}</ul>}
          <Link className="link" to={productPath(product)}>상품 상세 페이지 보기</Link>
        </div>
      )}
    </li>
  )
}

// 피팅 화면을 떠나지 않고 한 종류의 옷을 고르는 창. 옷을 누르면 바로 더하거나 바꾼다.
function SlotDialog({ slot, current, hasResult, onPick, onClose }) {
  const ref = useRef(null)
  const [type, setType] = useState('')
  const products = fittingProducts().filter((p) => (type ? p.type === type : slot.types.includes(p.type)))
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
              <span className="product-type">{p.type} · {p.color}</span>
              <span className="product-name">{p.name}</span>
              <span className="product-price">{won(p.price)}</span>
              {now && <span className="fit-pick-cta">지금 고른 옷</span>}
            </button>
          )
        })}
      </div>
      {products.length === 0 && <p className="muted">입어 볼 수 있는 {type || slot.label} 상품이 없어요.</p>}
    </dialog>
  )
}

const buyable = (product) => (product.soldOut ? [] : product.options.filter((o) => o.stock > 0))

// 입어 본 옷 담기 (F-FIT-08). 담을 옷과 사이즈를 골라 한 번에 장바구니에 넣는다.
function BuyBox({ products }) {
  const navigate = useNavigate()
  const [checked, setChecked] = useState(() => new Set(products.filter((p) => buyable(p).length).map((p) => p.id)))
  const [sizes, setSizes] = useState(() => Object.fromEntries(products.filter((p) => buyable(p).length === 1).map((p) => [p.id, buyable(p)[0].optionId])))
  const [message, setMessage] = useState('')
  const optionOf = (p) => p.options.find((o) => o.optionId === sizes[p.id])
  const chosen = products.filter((p) => checked.has(p.id))
  const total = chosen.reduce((sum, p) => sum + p.price + (optionOf(p)?.extraPrice ?? 0), 0)

  const check = (id, on) => {
    setMessage('')
    setChecked((prev) => { const next = new Set(prev); if (on) next.add(id); else next.delete(id); return next })
  }
  const add = () => {
    const missing = chosen.filter((p) => !optionOf(p))
    if (missing.length) { setMessage(`${missing.map((p) => p.name).join(', ')}의 사이즈를 골라 주세요.`); return }
    const failed = chosen.filter((p) => {
      const o = optionOf(p)
      return !addSampleItem({ productId: p.id, option: o.label, extraPrice: o.extraPrice, quantity: 1, stock: o.stock })
    })
    if (!failed.length) { navigate('/cart'); return }
    setChecked(new Set(failed.map((p) => p.id))) // 이미 담긴 옷을 또 담지 않게 실패한 옷만 남긴다
    setMessage(`${failed.map((p) => p.name).join(', ')}은(는) 장바구니 수량까지 합치면 재고를 넘어 담지 못했어요.${failed.length < chosen.length ? ' 나머지는 담았어요.' : ''}`)
  }

  return (
    <section className="fit-buy" aria-labelledby="fit-buy-title">
      <h2 id="fit-buy-title">입어 본 옷 담기</h2>
      <ul>
        {products.map((p) => {
          const off = buyable(p).length === 0
          return (
            <li key={p.id}>
              <label className="fit-buy-name">
                <input type="checkbox" disabled={off} checked={checked.has(p.id)} onChange={(e) => check(p.id, e.target.checked)} />
                <span>{p.name}<small>{off ? '품절이라 담을 수 없어요' : won(p.price + (optionOf(p)?.extraPrice ?? 0))}</small></span>
              </label>
              {!off && (
                <div className="size-grid" role="radiogroup" aria-label={`${p.name} 사이즈`}>
                  {p.options.map((o) => (
                    <label key={o.optionId} className={`option-chip${o.stock === 0 ? ' is-out' : ''}`}>
                      <input type="radio" name={`fit-size-${p.id}`} className="sr" disabled={o.stock === 0} checked={sizes[p.id] === o.optionId}
                        onChange={() => { setSizes((prev) => ({ ...prev, [p.id]: o.optionId })); check(p.id, true) }} />
                      <span>{o.size}</span>
                      {o.stock === 0 && <span className="option-state">품절</span>}
                    </label>
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {message && <p className="field-error" role="alert">{message}</p>}
      <div className="fit-buy-foot">
        <p>고른 옷 {chosen.length}벌 <strong>{won(total)}</strong></p>
        <button type="button" className="btn" disabled={!chosen.length} onClick={add}>장바구니 담기</button>
      </div>
    </section>
  )
}

function FittingPage({ outfit }) {
  const navigate = useNavigate()
  // 옷 고르기에서 쓰던 종류 필터로 돌아간다 (상품 상세 등에서 바로 들어왔으면 전체)
  const { fittingType, openId: wantedId } = useLocation().state ?? {}
  const pickerTo = fittingType ? `/fitting?type=${encodeURIComponent(fittingType)}` : '/fitting'
  // 방금 더한 옷이 있으면 그 옷의 정보를 펼쳐 둔다
  const [openId, setOpenId] = useState(outfit.some((p) => p.id === wantedId) ? wantedId : outfit[0]?.id)
  const [pickingSlot, setPickingSlot] = useState(null)
  const [photo, setPhotoState] = useState(getPhoto)
  const [photoError, setPhotoError] = useState('')
  const [stage, setStage] = useState('input') // input → running → done | failed
  const [requestKey, setRequestKey] = useState(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const fileRef = useRef(null)

  if (outfit.length === 0) {
    return (
      <div className="cart-page">
        <Empty title="가상 피팅을 할 수 없는 상품이에요" desc="피팅용 이미지가 준비된 옷만 입어 볼 수 있어요.">
          <Link className="btn secondary" to={pickerTo}>입어 볼 옷 고르기</Link>
        </Empty>
      </div>
    )
  }

  const pick = (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // 같은 파일을 다시 골라도 반응하게
    if (!file) return
    const problem = checkPhoto(file)
    if (problem) { setPhotoError(problem); return }
    setPhotoError('')
    setPhotoState(setPhoto(file))
    if (stage === 'failed') setStage('input')
  }
  const start = async () => {
    if (!photo) { setPhotoError('전신 사진을 먼저 골라 주세요.'); fileRef.current?.focus(); return }
    setError('')
    setStage('running')
    try {
      // 같은 색상이면 어떤 사이즈든 같은 피팅 이미지를 쓰므로 옷마다 첫 옵션을 보낸다
      const { requestKey: key } = await requestFitting({ optionIds: outfit.map((p) => p.options[0].optionId) })
      setRequestKey(key)
    } catch (err) {
      setError(fittingErrors[err.code] ?? fittingErrors.MODEL_FAILED)
      setStage('failed')
    }
  }
  const finish = async ({ status, errorCode }) => {
    if (status === 'FAILED') { setError(fittingErrors[errorCode] ?? fittingErrors.MODEL_FAILED); setStage('failed'); return }
    try {
      setResult(await fittingResult(requestKey))
      setStage('done')
    } catch {
      setError('결과를 이미 받았거나 지워졌어요. 다시 요청해 주세요.'); setStage('failed')
    }
  }
  const remaining = sampleAccountSummary.fittingRemaining
  const step = stage === 'done' ? 3 : 2
  const worn = outfit.length === 1 ? outfit[0].name : `${outfit.length}벌 함께`
  const editable = stage !== 'running'
  const emptySlots = outfit.length < FITTING_MAX_ITEMS ? fittingSlots.filter((s) => !outfit.some((p) => slotOf(p.type) === s)) : []
  // 옷이 바뀌면 주소가 바뀌고 화면이 사진 올리기 단계로 돌아간다. 고른 사진은 남는다.
  const change = (products, open) => navigate(`/fitting/${outfitText(products)}`, { replace: true, preventScrollReset: true, state: { fittingType, openId: open } })
  const remove = (p) => change(outfit.filter((x) => x.id !== p.id), openId)
  const wear = (p) => change(parseOutfit(outfitText([...outfit, p])), p.id)

  return (
    <div className="cart-page fit-page">
      <header className="cart-head">
        <div>
          <p className="eyebrow">Virtual Fitting</p>
          <h1>{stage === 'done' ? '입어 본 모습' : '가상 피팅'}</h1>
        </div>
        <p className="fit-quota">오늘 남은 가상 피팅 <strong>{remaining}</strong>/{FITTING_DAILY_LIMIT}회</p>
      </header>

      <ol className="fit-flow" aria-label="이용 순서">
        <li className="is-done"><span>1</span>옷 고르기</li>
        <li className={step === 2 ? 'is-now' : 'is-done'}><span>2</span>전신 사진 올리기</li>
        <li className={step === 3 ? 'is-now' : ''}><span>3</span>착용 모습 확인</li>
      </ol>

      <div className="fit-layout">
        <aside className="fit-outfit" aria-label="입어 볼 옷">
          <div className="fit-outfit-head">
            <h2>{stage === 'done' ? '입어 본 옷' : '입어 볼 옷'} <span>{outfit.length}벌</span></h2>
          </div>
          {editable && emptySlots.length > 0 && (
            <div className="fit-add">
              <p>{stage === 'done' ? '다른 옷도 더해서 다시 입어 볼까요?' : '함께 입어 볼 옷이 있나요? (선택)'}</p>
              <div>{emptySlots.map((s) => <button key={s.key} type="button" onClick={() => setPickingSlot(s)}>+ {s.label} 추가</button>)}</div>
            </div>
          )}
          <ul>
            {outfit.map((p) => (
              <OutfitItem key={p.id} product={p} open={openId === p.id} onToggle={() => setOpenId(openId === p.id ? null : p.id)}
                onSwap={editable ? () => setPickingSlot(slotOf(p.type)) : undefined}
                onRemove={outfit.length > 1 && stage !== 'done' ? () => remove(p) : undefined} />
            ))}
          </ul>
          {outfit.length > 1 && <p className="fit-outfit-total">합계 <strong>{won(outfit.reduce((sum, p) => sum + p.price, 0))}</strong></p>}
        </aside>
        {pickingSlot && (
          <SlotDialog slot={pickingSlot} current={outfit.find((p) => slotOf(p.type) === pickingSlot)} hasResult={stage === 'done'}
            onPick={wear} onClose={() => setPickingSlot(null)} />
        )}

        <section className="fit-main" aria-live="polite">
          {stage === 'done' && result ? (
            <>
              <div className="fit-compare">
                <figure><img src={photo.url} alt="내가 올린 원본 사진" /><figcaption>원본</figcaption></figure>
                <figure><img src={result.imageUrl} style={{ objectPosition: result.position }} alt={`${outfit.map((p) => p.name).join(', ')} 착용 모습`} /><figcaption>{worn} 착용</figcaption></figure>
              </div>
              <p className="notice">AI가 만든 이미지라 실제 착용감·사이즈·색감과 다를 수 있어요. 사이즈는 왼쪽 상품 정보의 실측표를 확인해 주세요.</p>
              <p className="muted fit-once">결과는 이 화면에서 한 번만 보여 드리고 서버에서는 바로 지워요. 새로고침하거나 나가면 다시 요청해야 해요.</p>
              <BuyBox products={outfit} />
              <div className="fit-after-links"><Link className="btn secondary" to={pickerTo}>다른 옷 입어 보기</Link></div>
            </>
          ) : (
            <>
              <div className="fit-photo">
                <label className={`fit-drop${photo ? ' has-photo' : ''}${photoError ? ' has-error' : ''}`}>
                  <input ref={fileRef} type="file" className="sr" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    disabled={stage === 'running'} onChange={pick} aria-describedby="fit-photo-help" />
                  {photo
                    ? <img src={photo.url} alt="고른 전신 사진 미리보기" />
                    : <span className="fit-drop-empty"><strong>전신 사진 고르기</strong><span>JPG·PNG·WEBP, 10MB 이하</span></span>}
                </label>
                <div className="fit-guide">
                  <h3>이런 사진이 잘 나와요</h3>
                  <ul>{guide.map((g) => <li key={g}>{g}</li>)}</ul>
                  <p id="fit-photo-help" className={photoError ? 'field-error' : 'muted'} role={photoError ? 'alert' : undefined}>
                    {photoError || '사진은 요청할 때만 보내고, 결과를 받으면 서버에서 바로 지워요.'}
                  </p>
                  {photo && stage !== 'running' && (
                    <button type="button" className="link" onClick={() => fileRef.current?.click()}>다른 사진으로 바꾸기</button>
                  )}
                </div>
              </div>

              {stage === 'running' && requestKey && <Progress requestKey={requestKey} onDone={finish} />}
              {stage === 'failed' && (
                <div className="notice notice-error fit-error" role="alert">
                  <p>{error}</p>
                </div>
              )}

              <div className="fit-actions">
                <button type="button" className="btn fit-start" disabled={stage === 'running' || remaining <= 0} onClick={start}>
                  {stage === 'running' ? '만드는 중…' : stage === 'failed' ? '다시 시도' : '가상 피팅 시작'}
                </button>
                <p className="muted">{remaining <= 0 ? fittingErrors.LIMIT : '성공했을 때만 횟수 1회를 써요. 처리 중에는 다른 가상 체험을 요청할 수 없어요.'}</p>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

// 다른 옷으로 바꾸면 화면 상태를 새로 시작한다 (사진은 유지)
export default function FittingRoute() {
  const { productId } = useParams()
  const outfit = parseOutfit(productId)
  return <FittingPage key={outfitText(outfit)} outfit={outfit} />
}
