import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { checkPlacementSize, fetchPlacementProduct, sizeCheckErrors } from '../../api/placementApi.js'
import { addToCart, cartErrorMessage, useCart } from '../../cart/cartStore.js'
import { CartAddedDialog } from '../../components/cart/CartAddedDialog.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { PlacementFlow } from '../../components/placement/PlacementFlow.jsx'
import { RoomViewer } from '../../components/placement/RoomViewer.jsx'
import { SizeCheckResult } from '../../components/placement/SizeCheckResult.jsx'
import { checkPhoto } from '../../data/sampleFitting.js'
import { SPACE_MAX_MM, samplePlacementProduct, sampleSizeCheck } from '../../data/samplePlacement.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { emptyLayout } from '../../utils/placementLayout.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { won } from '../../utils/format.js'

// F-03/F-04 가상 가구 배치:
//   F-FUR-03 옵션 고르기 · F-FUR-01 방 사진 미리보기 · F-FUR-02 방 크기 입력 · F-FUR-04 규격 비교 · F-FUR-09 구매 연결
// 규격을 비교하면 입력한 크기의 방을 3D로 열어 가구를 놓아 본다(RoomViewer).
// 방 사진은 브라우저에만 두고 아직 서버로 보내지 않는다. 사진으로 방을 입체로 만드는 것(요청·상태·결과)은 서버 API가 나오면 붙인다.
// API: GET /api/placements/products · POST /api/placements/size-check
export default function PlacementPage() {
  const { productId } = useParams()
  const request = useMemberRequest({ productId }, fetchPlacementProduct, samplePlacementProduct)
  usePageTitle(request.data ? `${request.data.name} 배치` : '가구 배치')

  if (request.data) return <PlacementWorkspace key={request.data.id} product={request.data} />
  return (
    <div className="cart-page fit-page">
      {request.missing ? (
        <div className="empty">
          <h2>배치해 볼 수 없는 가구예요</h2>
          <p className="muted">배치용 이미지가 없거나 판매하지 않는 가구예요.</p>
          <Link className="btn secondary" to="/placement">다른 가구 고르기</Link>
        </div>
      ) : (
        <LoadState request={request} loading="가구 정보를 불러오는 중이에요…" title="가구 정보를 불러오지 못했어요" />
      )}
    </div>
  )
}

const spaceFields = [['width', '가로'], ['depth', '깊이'], ['height', '높이']]
const emptySpace = { width: '', depth: '', height: '' }
const mm = (n) => Number(n).toLocaleString('ko-KR', { maximumFractionDigits: 1 })

// 서버와 같은 범위: 0 초과 100,000mm 이하
function spaceErrors(space) {
  const errors = {}
  for (const [key, label] of spaceFields) {
    const v = space[key].trim()
    if (!v) errors[key] = `${label}를 입력해 주세요.`
    else if (!/^\d+(\.\d+)?$/.test(v)) errors[key] = '숫자만 입력해 주세요.'
    else if (Number(v) <= 0) errors[key] = '0보다 커야 해요.'
    else if (Number(v) > SPACE_MAX_MM) errors[key] = `${mm(SPACE_MAX_MM)}mm 이하로 입력해 주세요.`
  }
  return errors
}

function PlacementWorkspace({ product }) {
  const { source } = useCart()
  const [optionId, setOptionId] = useState(() => (product.options.find((o) => !o.soldOut) ?? product.options[0]).optionId)
  const option = product.options.find((o) => o.optionId === optionId)
  const [space, setSpace] = useState(emptySpace)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [checking, setChecking] = useState(false)
  const [check, setCheck] = useState(null) // { result, furniture, margin, optionId, space }

  const [room, setRoom] = useState(null) // 3D 방 크기(mm, 숫자). 옵션을 바꿔도 방은 그대로 둔다
  const [layout, setLayout] = useState(emptyLayout) // 3D 방에 놓은 가구들. 방 크기를 고쳐도 그대로 둔다

  const changeOption = (id) => { setOptionId(id); setCheck(null) }
  const changeSpace = (key, value) => {
    setSpace((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
    setFormError('')
    setCheck(null) // 값이 바뀌면 이전 결과와 3D 방은 맞지 않는다
    setRoom(null)
  }

  const handleCheck = async (e) => {
    e.preventDefault()
    const found = spaceErrors(space)
    setErrors(found)
    setFormError('')
    if (Object.keys(found).length) {
      document.getElementById(`pl-space-${Object.keys(found)[0]}`)?.focus()
      return
    }
    const sent = { ...space }
    setChecking(true)
    try {
      const result = await (source === 'sample' ? sampleSizeCheck : checkPlacementSize)({ optionId, space: sent })
      setCheck({ ...result, optionId, space: sent })
      setRoom({ width: Number(sent.width), depth: Number(sent.depth), height: Number(sent.height) })
    } catch (error) {
      const { fields, form } = sizeCheckErrors(error)
      setErrors(fields)
      setFormError(form)
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="cart-page fit-page pl-page">
      <header className="cart-head pl-head">
        <div>
          <p className="eyebrow">Furniture Placement</p>
          <h1>내 방에 놓아 보기</h1>
          <p className="muted">방 크기를 넣으면 들어가는지 비교하고, 3D 방에 실제 크기로 놓아 볼 수 있어요.</p>
        </div>
        <Link className="link" to="/placement">← 다른 가구 고르기</Link>
      </header>

      <PlacementFlow step={room ? 3 : 2} />

      <div className="pl-layout">
        <PlacementProduct product={product} optionId={optionId} onChange={changeOption} />

        <div className="pl-main">
          <RoomPhoto />

          <form className="pl-space" onSubmit={handleCheck} noValidate>
            <h2>방 크기</h2>
            <p className="muted">가구를 놓을 공간의 가로·깊이·높이를 mm 단위로 넣어 주세요. (1m = 1,000mm)</p>
            <div className="pl-space-fields">
              {spaceFields.map(([key, label]) => (
                <div key={key} className={`form-field${errors[key] ? ' has-error' : ''}`}>
                  <label htmlFor={`pl-space-${key}`}>{label}</label>
                  <span className="pl-unit-input">
                    <input id={`pl-space-${key}`} inputMode="decimal" autoComplete="off"
                      value={space[key]} onChange={(e) => changeSpace(key, e.target.value)} placeholder={key === 'height' ? '2400' : '3000'}
                      aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `pl-space-${key}-error` : undefined} />
                    <span aria-hidden="true">mm</span>
                  </span>
                  {errors[key] && <p id={`pl-space-${key}-error`} className="field-error">{errors[key]}</p>}
                </div>
              ))}
            </div>
            {formError && <p className="field-error" role="alert">{formError}</p>}
            <button type="submit" className="btn" disabled={checking}>{checking ? '비교하는 중…' : '들어가는지 비교하기'}</button>
          </form>

          {check && <SizeCheckResult check={check} space={check.space} />}

          <section className="pl-next" aria-labelledby="pl-next-title">
            <h2 id="pl-next-title">3D로 배치해 보기</h2>
            {room
              ? <RoomViewer room={room} option={option} product={product} layout={layout} onLayoutChange={setLayout} />
              : <p className="muted">위에서 방 크기를 넣고 ‘들어가는지 비교하기’를 누르면, 그 크기의 방에 가구를 놓아 볼 수 있어요.</p>}
          </section>
        </div>
      </div>

      <PlacementBuyBox product={product} option={option}
        extras={layout.extras.map((e) => ({ key: e.key, product: e.product, option: e.product.options.find((o) => o.optionId === e.optionId) }))} />
    </div>
  )
}

// 가구와 옵션 고르기 (F-FUR-03). 품절 옵션도 배치해 볼 수 있어서 고를 수 있게 둔다
function PlacementProduct({ product, optionId, onChange }) {
  const option = product.options.find((o) => o.optionId === optionId)
  return (
    <aside className="pl-product" aria-labelledby="pl-product-name">
      <span className="product-thumb">
        {(option.imageUrl ?? product.imageUrl) && <img src={option.imageUrl ?? product.imageUrl} alt="" />}
        {option.soldOut && <span className="sold-out">품절</span>}
      </span>
      <p className="product-type">{product.brand ? `${product.type} · ${product.brand}` : product.type}</p>
      <h2 id="pl-product-name">{product.name}</h2>
      <p className="pl-price">{won(option.price)}</p>
      <fieldset className="pl-options">
        <legend>옵션</legend>
        {product.options.map((o) => (
          <label key={o.optionId} className="pl-option">
            <input type="radio" name="pl-option" checked={o.optionId === optionId} onChange={() => onChange(o.optionId)} />
            <span>
              <strong>{o.label}{o.soldOut && <em> · 품절</em>}</strong>
              <small>{o.widthMm ? `가로 ${mm(o.widthMm)} × 깊이 ${mm(o.depthMm)} × 높이 ${mm(o.heightMm)}mm` : '규격 정보 없음'}</small>
            </span>
          </label>
        ))}
      </fieldset>
    </aside>
  )
}

// 방 사진 고르기·미리보기 (F-FUR-01). 지금은 브라우저에서만 보여 주고 서버로 보내지 않는다
function RoomPhoto() {
  const [photo, setPhoto] = useState(null) // { name, url }
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])

  const handlePick = (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // 같은 파일을 다시 골라도 반응하게
    if (!file) return
    const problem = checkPhoto(file)
    if (problem) { setError(problem); return }
    setError('')
    setPhoto({ name: file.name, url: URL.createObjectURL(file) })
  }

  return (
    <section className="pl-photo" aria-labelledby="pl-photo-title">
      <h2 id="pl-photo-title">방 사진</h2>
      <div className="fit-photo">
        <label className={`fit-drop pl-drop${photo ? ' has-photo' : ''}${error ? ' has-error' : ''}`}>
          <input ref={fileRef} type="file" className="sr" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handlePick} aria-describedby="pl-photo-help" />
          {photo
            ? <img src={photo.url} alt="고른 방 사진 미리보기" />
            : <span className="fit-drop-empty"><strong>방 사진 고르기</strong><span>JPG·PNG·WEBP, 10MB 이하</span></span>}
        </label>
        <div className="fit-guide">
          <h3>이런 사진이 좋아요</h3>
          <ul>
            <li>가구를 놓을 바닥이 넓게 보이는 사진</li>
            <li>바닥 네 모서리가 보이도록 조금 위에서 찍은 사진</li>
            <li>밝고 흔들리지 않은 사진</li>
          </ul>
          <p id="pl-photo-help" className={error ? 'field-error' : 'muted'} role={error ? 'alert' : undefined}>
            {error || '사진은 서버로 보내지 않고 이 화면에서만 보여요. 지금 3D 방은 사진이 아니라 입력한 크기로 그려요.'}
          </p>
          {photo && <button type="button" className="link" onClick={() => fileRef.current?.click()}>다른 사진으로 바꾸기</button>}
        </div>
      </div>
    </section>
  )
}

// 구매 연결 (F-FUR-09). 고른 옵션을 담는다. 품절이면 담을 수 없다.
// 3D 방에 가구를 더 놓았으면(extras) 놓은 가구 전부를 체크 목록으로 보여 주고, 고른 것만 한 번에 담는다
function PlacementBuyBox({ product, option, extras }) {
  if (extras.length) return <PlacedFurnitureBuyBox lines={[{ key: 'main', product, option }, ...extras]} />
  return <SingleBuyBox product={product} option={option} />
}

function SingleBuyBox({ product, option }) {
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')
  const [added, setAdded] = useState(null)

  const handleAdd = async () => {
    setMessage('')
    setAdding(true)
    try {
      await addToCart({ optionId: option.optionId, quantity: 1, sample: option.sample })
      setAdded([{ name: product.name, detail: `${option.label} · 1개`, imageUrl: option.imageUrl ?? product.imageUrl }])
    } catch (error) {
      setMessage(cartErrorMessage(error))
    } finally {
      setAdding(false)
    }
  }

  return (
    <section className="fit-buy pl-buy" aria-labelledby="pl-buy-title">
      {added && <CartAddedDialog lines={added} onClose={() => setAdded(null)} />}
      <h2 id="pl-buy-title">이 가구 사기</h2>
      <div className="fit-buy-foot">
        <p>{option.label} <strong>{won(option.price)}</strong>{option.soldOut && <small> · 품절이라 담을 수 없어요</small>}</p>
        <div className="pl-buy-actions">
          <Link className="btn secondary" to={product.detailPath}>상품 자세히 보기</Link>
          <button type="button" className="btn" disabled={option.soldOut || adding} onClick={handleAdd}>{adding ? '담는 중…' : '장바구니 담기'}</button>
        </div>
      </div>
      {message && <p className="field-error" role="alert">{message}</p>}
    </section>
  )
}

// 놓은 가구 한 번에 담기. 같은 가구를 두 개 놓았으면 두 번 담긴다(장바구니에서 수량 2).
// 처음에는 담을 수 있는 가구가 모두 체크돼 있고, 담은 가구는 다시 담지 않게 체크를 푼다
function PlacedFurnitureBuyBox({ lines }) {
  const [unchecked, setUnchecked] = useState(() => new Set()) // 새로 놓은 가구는 체크된 채로 나오게 '푼 것'만 기억한다
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')
  const [added, setAdded] = useState(null)
  const chosen = lines.filter((l) => !l.option.soldOut && !unchecked.has(l.key))
  const total = chosen.reduce((sum, l) => sum + l.option.price, 0)

  const check = (key, on) => {
    setMessage('')
    setUnchecked((prev) => { const next = new Set(prev); if (on) next.delete(key); else next.add(key); return next })
  }
  const handleAdd = async () => {
    setMessage('')
    setAdding(true)
    const done = []
    const failed = []
    for (const l of chosen) {
      try {
        await addToCart({ optionId: l.option.optionId, quantity: 1, sample: l.option.sample })
        done.push(l)
      } catch (error) {
        failed.push(`${l.product.name}: ${cartErrorMessage(error)}`)
      }
    }
    setAdding(false)
    setUnchecked((prev) => new Set([...prev, ...done.map((l) => l.key)]))
    if (done.length) setAdded(done.map((l) => ({ name: l.product.name, detail: `${l.option.label} · 1개`, imageUrl: l.option.imageUrl ?? l.product.imageUrl })))
    if (failed.length) setMessage(`담지 못한 가구가 있어요. ${failed.join(' / ')}${done.length ? ' 나머지는 담았어요.' : ''}`)
  }

  return (
    <section className="fit-buy pl-buy" aria-labelledby="pl-buy-title">
      {added && <CartAddedDialog lines={added} onClose={() => setAdded(null)} />}
      <h2 id="pl-buy-title">놓은 가구 사기</h2>
      <ul>
        {lines.map((l) => (
          <li key={l.key}>
            <label className="fit-buy-name">
              <input type="checkbox" disabled={l.option.soldOut} checked={!l.option.soldOut && !unchecked.has(l.key)} onChange={(e) => check(l.key, e.target.checked)} />
              <span>{l.product.name}<small>{l.option.label} · {l.option.soldOut ? '품절이라 담을 수 없어요' : won(l.option.price)}</small></span>
            </label>
            <a className="link" href={l.product.detailPath} target="_blank" rel="noreferrer">상품 보기</a>
          </li>
        ))}
      </ul>
      {message && <p className="field-error" role="alert">{message}</p>}
      <div className="fit-buy-foot">
        <p>고른 가구 {chosen.length}개 <strong>{won(total)}</strong></p>
        <button type="button" className="btn" disabled={!chosen.length || adding} onClick={handleAdd}>{adding ? '담는 중…' : '고른 가구 담기'}</button>
      </div>
    </section>
  )
}
