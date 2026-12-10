import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Empty } from '../components/ui.jsx'
import { sampleAccountSummary } from '../data/sampleAccount.js'
import { addSampleItem } from '../data/sampleCart.js'
import {
  checkPhoto, FITTING_DAILY_LIMIT, FITTING_TIMEOUT_SEC, fittingErrors, fittingResult, fittingStatus,
  getPhoto, POLL_MS, requestFitting, setPhoto,
} from '../data/sampleFitting.js'
import { getSampleDetail } from '../data/sampleProductDetail.js'
import { productPath } from '../data/sampleProducts.js'
import { won } from '../utils/format.js'

// C-03 피팅 요청 → C-04 피팅 결과 (F-FIT-01 사진 · 04 요청 · 06 상태 · 07 결과 비교 · 08 구매 · 09 오류).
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

function BuyBox({ product }) {
  const navigate = useNavigate()
  const available = product.options.filter((o) => o.stock > 0)
  const [optionId, setOptionId] = useState(available.length === 1 ? available[0].optionId : '')
  const [message, setMessage] = useState('')
  const option = product.options.find((o) => o.optionId === optionId)

  if (product.soldOut || available.length === 0) {
    return <p className="notice">품절된 상품이라 지금은 담을 수 없어요. 입어 본 모습만 확인할 수 있어요.</p>
  }
  const add = () => {
    if (!option) { setMessage('사이즈를 골라 주세요.'); return }
    if (!addSampleItem({ productId: product.id, option: option.label, extraPrice: option.extraPrice, quantity: 1, stock: option.stock })) {
      setMessage(`장바구니에 담긴 수량까지 합치면 재고(${option.stock}개)를 넘어요.`); return
    }
    navigate('/cart')
  }
  return (
    <div className="fit-buy">
      <fieldset className="pd-option-set">
        <legend>사이즈</legend>
        <div className="size-grid">
          {product.options.map((o) => (
            <label key={o.optionId} className={`option-chip${o.stock === 0 ? ' is-out' : ''}`}>
              <input type="radio" name="fit-size" className="sr" disabled={o.stock === 0} checked={optionId === o.optionId}
                onChange={() => { setOptionId(o.optionId); setMessage('') }} />
              <span>{o.size}</span>
              {o.stock === 0 && <span className="option-state">품절</span>}
            </label>
          ))}
        </div>
      </fieldset>
      {message && <p className="field-error" role="alert">{message}</p>}
      <button type="button" className="btn" onClick={add}>장바구니 담기</button>
    </div>
  )
}

function FittingPage({ productId }) {
  // 옷 고르기에서 쓰던 종류 필터로 돌아간다 (상품 상세 등에서 바로 들어왔으면 전체)
  const fittingType = useLocation().state?.fittingType
  const pickerTo = fittingType ? `/fitting?type=${encodeURIComponent(fittingType)}` : '/fitting'
  const product = getSampleDetail(productId)
  const [photo, setPhotoState] = useState(getPhoto)
  const [photoError, setPhotoError] = useState('')
  const [stage, setStage] = useState('input') // input → running → done | failed
  const [requestKey, setRequestKey] = useState(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const fileRef = useRef(null)

  if (!product || product.category !== 'clothes' || !product.canTry) {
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
      // 같은 색상이면 어떤 사이즈든 같은 피팅 이미지를 쓰므로 첫 옵션을 보낸다
      const { requestKey: key } = await requestFitting({ optionId: product.options[0].optionId })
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
        <aside className="fit-product" aria-label="입어 볼 옷">
          <img src={product.imageUrl} alt="" />
          <p className="product-type">{product.type}</p>
          <h2>{product.name}</h2>
          <p className="fit-product-price">{won(product.price)}</p>
          <p className="muted">색상 {product.color}{product.soldOut && <span className="fit-sold"> · 품절</span>}</p>
          <div className="fit-product-links">
            <Link className="link" to={pickerTo}>다른 옷 고르기</Link>
            <Link className="link" to={productPath(product)}>상품 상세</Link>
          </div>
        </aside>

        <section className="fit-main" aria-live="polite">
          {stage === 'done' && result ? (
            <>
              <div className="fit-compare">
                <figure><img src={photo.url} alt="내가 올린 원본 사진" /><figcaption>원본</figcaption></figure>
                <figure><img src={result.imageUrl} alt={`${product.name}을 입은 모습`} /><figcaption>{product.name} 착용</figcaption></figure>
              </div>
              <p className="notice">AI가 만든 이미지라 실제 착용감·사이즈·색감과 다를 수 있어요. 사이즈는 상품 상세의 실측표를 확인해 주세요.</p>
              <p className="muted fit-once">결과는 이 화면에서 한 번만 보여 드리고 서버에서는 바로 지워요. 새로고침하거나 나가면 다시 요청해야 해요.</p>
              <div className="fit-after">
                <BuyBox product={product} />
                <div className="fit-after-links">
                  <Link className="btn secondary" to={pickerTo}>다른 옷 입어 보기</Link>
                  <Link className="btn secondary" to={productPath(product)}>상품 상세로</Link>
                </div>
              </div>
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
  return <FittingPage key={productId} productId={productId} />
}
