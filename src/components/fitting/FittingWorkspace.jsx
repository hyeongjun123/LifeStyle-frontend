import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Empty } from '../common/Empty.jsx'
import { FittingBuyBox } from './FittingBuyBox.jsx'
import { FittingProgress } from './FittingProgress.jsx'
import { FittingQuota } from './FittingQuota.jsx'
import { OutfitDetails } from './OutfitDetails.jsx'
import { OutfitItem } from './OutfitItem.jsx'
import { SlotDialog } from './SlotDialog.jsx'
import { FITTING_MAX_ITEMS, fittingPath, fittingSlots, pickOutfit, slotOf, wearOptionId } from '../../data/fittingSlots.js'
import { checkPhoto, fittingErrors, getPhoto, setPhoto } from '../../data/sampleFitting.js'
import { useAiQuota } from '../../hooks/useAiQuota.js'
import { useFittingWork } from '../../hooks/useFittingWork.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { won } from '../../utils/format.js'
import { colorsOf } from '../../utils/productOptions.js'

const guide = [
  '머리부터 발끝까지 전신이 나온 정면 사진',
  '한 사람만, 팔이 몸을 가리지 않게',
  '밝고 단순한 배경, 몸에 붙는 옷이면 더 정확해요',
]

export function FittingWorkspace({ outfit }) {
  usePageTitle('가상 피팅')
  const navigate = useNavigate()
  const work = useFittingWork()
  // 옷 고르기에서 쓰던 종류 필터로 돌아간다 (상품 상세 등에서 바로 들어왔으면 전체)
  const fittingType = useLocation().state?.fittingType
  const pickerTo = fittingType ? `/fitting?type=${encodeURIComponent(fittingType)}` : '/fitting'
  const [pickingSlot, setPickingSlot] = useState(null)
  const [photo, setPhotoState] = useState(getPhoto)
  const [photoError, setPhotoError] = useState('')
  const [stage, setStage] = useState('input') // input → running → done | failed
  const quota = useAiQuota(stage)?.fitting // 피팅이 끝나면 다시 불러온다
  const [requestKey, setRequestKey] = useState(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const fileRef = useRef(null)
  const detailsRef = useRef(null)
  // 서버에서 받은 결과 이미지는 브라우저 안 주소라 화면을 떠나면 풀어 준다
  useEffect(() => () => { if (result?.local) URL.revokeObjectURL(result.imageUrl) }, [result])

  const failWith = ({ code, message }) => { setError(message ?? fittingErrors[code] ?? fittingErrors.MODEL_FAILED); setStage('failed') }

  if (outfit.length === 0) {
    return (
      <div className="cart-page">
        <Empty title="가상 피팅을 할 수 없는 상품이에요" desc="피팅용 이미지가 준비된 옷만 입어 볼 수 있어요.">
          <Link className="btn secondary" to={pickerTo}>입어 볼 옷 고르기</Link>
        </Empty>
      </div>
    )
  }

  const handlePickPhoto = (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // 같은 파일을 다시 골라도 반응하게
    if (!file) return
    const problem = checkPhoto(file)
    if (problem) { setPhotoError(problem); return }
    setPhotoError('')
    setPhotoState(setPhoto(file))
    if (stage === 'failed') setStage('input')
  }
  const handleStart = async () => {
    if (!photo) { setPhotoError('전신 사진을 먼저 골라 주세요.'); fileRef.current?.focus(); return }
    setError('')
    setStage('running')
    try {
      const { requestKey: key } = await work.request({ optionIds: outfit.map(wearOptionId), file: photo.file })
      setRequestKey(key)
    } catch (err) {
      failWith(work.errorOf(err))
    }
  }
  const handleFinish = async ({ status, errorCode }) => {
    if (status === 'FAILED') { failWith({ code: errorCode }); return }
    try {
      setResult(await work.result(requestKey))
      setStage('done')
    } catch {
      setError('결과를 이미 받았거나 지워졌어요. 다시 요청해 주세요.'); setStage('failed')
    }
  }
  const limitReached = Boolean(quota) && quota.remaining <= 0
  const step = stage === 'done' ? 3 : 2
  const worn = outfit.length === 1 ? outfit[0].name : `${outfit.length}벌 함께`
  const editable = stage !== 'running'
  const emptySlots = outfit.length < FITTING_MAX_ITEMS ? fittingSlots.filter((s) => !outfit.some((p) => slotOf(p.type) === s)) : []
  // 옷이 바뀌면 주소가 바뀌고 화면이 사진 올리기 단계로 돌아간다. 고른 사진은 남는다.
  const change = (products) => navigate(fittingPath(products), { replace: true, preventScrollReset: true, state: { fittingType } })
  const remove = (p) => change(outfit.filter((x) => x.id !== p.id))
  const changeColor = (p, wearColor) => change(outfit.map((x) => (x.id === p.id ? { ...x, wearColor } : x)))
  const handleWear = (p) => change(pickOutfit([...outfit, p]))

  return (
    <div className="cart-page fit-page">
      <header className="cart-head">
        <div>
          <p className="eyebrow">Virtual Fitting</p>
          <h1>{stage === 'done' ? '입어 본 모습' : '가상 피팅'}</h1>
        </div>
        <FittingQuota quota={quota} />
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
            <button type="button" className="link" onClick={() => detailsRef.current?.scrollIntoView({ behavior: 'smooth' })}>상세 정보 {outfit.length > 1 ? '비교' : '보기'} ↓</button>
          </div>
          {editable && emptySlots.length > 0 && (
            <div className="fit-add">
              <p>{stage === 'done' ? '다른 옷도 더해서 다시 입어 볼까요?' : '함께 입어 볼 옷이 있나요? (선택)'}</p>
              <div>{emptySlots.map((s) => <button key={s.key} type="button" onClick={() => setPickingSlot(s)}>+ {s.label} 추가</button>)}</div>
            </div>
          )}
          <ul>
            {outfit.map((p) => (
              <OutfitItem key={p.id} product={p}
                onColor={editable && stage !== 'done' ? (color) => changeColor(p, color) : undefined}
                onSwap={editable ? () => setPickingSlot(slotOf(p.type)) : undefined}
                onRemove={outfit.length > 1 && stage !== 'done' ? () => remove(p) : undefined} />
            ))}
          </ul>
          {outfit.length > 1 && <p className="fit-outfit-total">합계 <strong>{won(outfit.reduce((sum, p) => sum + p.price, 0))}</strong></p>}
        </aside>
        {pickingSlot && (
          <SlotDialog slot={pickingSlot} current={outfit.find((p) => slotOf(p.type) === pickingSlot)} hasResult={stage === 'done'}
            onPick={handleWear} onClose={() => setPickingSlot(null)} />
        )}

        <section className="fit-main" aria-live="polite">
          {stage === 'done' && result ? (
            <>
              <div className="fit-compare">
                <figure><img src={photo.url} alt="내가 올린 원본 사진" /><figcaption>원본</figcaption></figure>
                <figure><img src={result.imageUrl} style={{ objectPosition: result.position }} alt={`${outfit.map((p) => p.name).join(', ')} 착용 모습`} /><figcaption>{worn} 착용</figcaption></figure>
              </div>
              <p className="notice">AI가 만든 이미지라 실제 착용감·사이즈·색감과 다를 수 있어요. 사이즈는 아래 상세 정보의 실측표를 확인해 주세요.</p>
              <p className="muted fit-once">결과는 이 화면에서 한 번만 보여 드리고 서버에서는 바로 지워요. 새로고침하거나 나가면 다시 요청해야 해요.</p>
              <FittingBuyBox products={outfit} />
              <div className="fit-after-links">
                {outfit.some((p) => colorsOf(p.options).length > 1) && (
                  <button type="button" className="btn secondary" onClick={() => { setResult(null); setStage('input') }}>색상 바꿔 다시 입어 보기</button>
                )}
                <Link className="btn secondary" to={pickerTo}>다른 옷 입어 보기</Link></div>
            </>
          ) : (
            <>
              <div className="fit-photo">
                <label className={`fit-drop${photo ? ' has-photo' : ''}${photoError ? ' has-error' : ''}`}>
                  <input ref={fileRef} type="file" className="sr" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    disabled={stage === 'running'} onChange={handlePickPhoto} aria-describedby="fit-photo-help" />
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

              {stage === 'running' && requestKey && <FittingProgress requestKey={requestKey} readStatus={work.status} onDone={handleFinish} />}
              {stage === 'failed' && (
                <div className="notice notice-error fit-error" role="alert">
                  <p>{error}</p>
                </div>
              )}

              <div className="fit-actions">
                <button type="button" className="btn fit-start" disabled={stage === 'running' || limitReached} onClick={handleStart}>
                  {stage === 'running' ? '만드는 중…' : stage === 'failed' ? '다시 시도' : '가상 피팅 시작'}
                </button>
                <p className="muted">{limitReached ? fittingErrors.LIMIT : '성공했을 때만 횟수 1회를 써요. 처리 중에는 다른 가상 체험을 요청할 수 없어요.'}</p>
              </div>
            </>
          )}
        </section>
      </div>

      <OutfitDetails products={outfit} sectionRef={detailsRef} />
    </div>
  )
}
