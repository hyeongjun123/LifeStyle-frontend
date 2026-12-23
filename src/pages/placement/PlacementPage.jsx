import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { checkPlacementSize, fetchPlacementProduct, sizeCheckErrors } from '../../api/placementApi.js'
import { addToCart, cartErrorMessage, useCart } from '../../cart/cartStore.js'
import { CartAddedDialog } from '../../components/cart/CartAddedDialog.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { FittingProgress } from '../../components/fitting/FittingProgress.jsx'
import { FloorCornerPicker } from '../../components/placement/FloorCornerPicker.jsx'
import { PlacementFlow } from '../../components/placement/PlacementFlow.jsx'
import { FloorSizeHint } from '../../components/placement/FloorSizeHint.jsx'
import { RoomViewer } from '../../components/placement/RoomViewer.jsx'
import { SizeCheckResult } from '../../components/placement/SizeCheckResult.jsx'
import { checkPhoto } from '../../data/sampleFitting.js'
import { SPACE_MAX_MM, samplePlacementProduct, sampleSizeCheck } from '../../data/samplePlacement.js'
import { useLeaveWarning } from '../../hooks/useLeaveWarning.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { usePlacementWork } from '../../hooks/usePlacementWork.js'
import { emptyLayout, hasSize } from '../../utils/placementLayout.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { won } from '../../utils/format.js'

// F-03/F-04 가상 가구 배치:
//   F-FUR-03 옵션 고르기 · F-FUR-01 방 사진 · F-FUR-02 방 크기 입력 · F-FUR-04 규격 비교 · F-FUR-09 구매 연결
//   F-FUR-05 배치 요청 · F-FUR-07 처리 상태 · F-FUR-08 결과
// 규격을 비교하면 입력한 크기의 방을 3D로 열어 가구를 놓아 본다(RoomViewer).
// 방 사진에서 바닥 네 모서리를 찍고 '사진으로 방 만들기'를 누르면 서버가 깊이를 계산해 사진 속 방을 입체로 돌려준다(하루 한도는 관리자가 정한다).
// 결과는 한 번만 받을 수 있어서, 받은 뒤 화면을 떠나려 하면 묻는다. 규칙은 팀 문서 '가구배치_3D_프론트.md'.
// API: GET /api/placements/products · POST /api/placements/size-check · POST /api/placements · GET /api/placements/{key}(/result, /room)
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

  const [photo, setPhoto] = useState(null) // { file, url, name, width, height } 브라우저에 있는 방 사진
  const [photoError, setPhotoError] = useState('')
  const [points, setPoints] = useState([]) // 바닥 네 모서리 (사진 비율 0~1)
  const [cornerError, setCornerError] = useState('')
  const [photoRoom, setPhotoRoom] = useState(null) // { result, imageUrl, room(방 메시 geometry 또는 null) } 사진으로 만든 방 (다시 받을 수 없다)
  const [shown, setShown] = useState('photo') // 두 방이 다 있으면 어느 쪽을 보여 줄지
  useLeaveWarning(Boolean(photoRoom), '사진으로 만든 방은 다시 받을 수 없어요. 이 화면을 떠나면 처음부터 다시 만들어야 해요. 떠날까요?')

  const pickPhoto = (next) => { setPhoto(next); setPoints([]); setCornerError('') }
  const changePoints = (next) => { setPoints(next); setCornerError('') }
  const receivePhotoRoom = (next) => { setPhotoRoom(next); setShown('photo') }
  // 결과는 받을 때의 사진을 따로 들고 있어서, 다른 사진을 골라도 그대로 보인다
  useEffect(() => () => { if (photoRoom) { URL.revokeObjectURL(photoRoom.imageUrl); photoRoom.room?.dispose() } }, [photoRoom])

  const changeOption = (id) => { setOptionId(id); setCheck(null) } // 사진으로 만든 방은 그대로 두고 가구만 바뀐다
  const changeSpace = (key, value) => {
    setSpace((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
    setFormError('')
    setCheck(null) // 값이 바뀌면 이전 결과와 3D 방은 맞지 않는다
    setRoom(null)
  }

  // 사진에서 어림한 크기를 넣는다. 높이는 비어 있을 때만 보통 천장 높이로 채운다
  const applySize = (size) => {
    changeSpace('width', String(size.width))
    changeSpace('depth', String(size.depth))
    if (!space.height.trim()) changeSpace('height', '2400')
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
          <RoomPhoto photo={photo} onPick={pickPhoto} error={photoError} onError={setPhotoError}
            points={points} onPointsChange={changePoints} cornerError={cornerError} />

          <form className="pl-space" onSubmit={handleCheck} noValidate>
            <h2>방 크기</h2>
            <p className="muted">가구를 놓을 공간의 가로·깊이·높이를 mm 단위로 넣어 주세요. (1m = 1,000mm){photo && ' 사진을 올렸다면 방 전체가 아니라 네 점으로 표시한 바닥의 크기를 넣어 주세요.'}</p>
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
            {photo && points.length === 4 && (
              <FloorSizeHint points={points} aspect={photo.height / photo.width} width={Number(space.width) || 0} depth={Number(space.depth) || 0} onApply={applySize} />
            )}
            {formError && <p className="field-error" role="alert">{formError}</p>}
            <button type="submit" className="btn" disabled={checking}>{checking ? '비교하는 중…' : '들어가는지 비교하기'}</button>
          </form>

          {check && <SizeCheckResult check={check} space={check.space} />}

          <PhotoRoomRequest photo={photo} points={points} check={check} option={option} hasRoom={Boolean(photoRoom)}
            onPhotoError={setPhotoError} onCornerError={setCornerError} onSpaceErrors={setErrors} onDone={receivePhotoRoom} />

          <section className="pl-next" aria-labelledby="pl-next-title">
            <h2 id="pl-next-title">3D로 배치해 보기</h2>
            {photoRoom && room && (
              <div className="pl-room-tabs" role="group" aria-label="볼 방">
                {[['photo', '사진으로 만든 방'], ['size', '크기로 만든 방']].map(([key, label]) => (
                  <button key={key} type="button" className="chip" aria-pressed={shown === key} onClick={() => setShown(key)}>{label}</button>
                ))}
              </div>
            )}
            {photoRoom && (shown === 'photo' || !room)
              ? <RoomViewer key="photo" photo={photoRoom} option={option} product={product} layout={layout} onLayoutChange={setLayout} />
              : room
                ? <RoomViewer key="size" room={room} option={option} product={product} layout={layout} onLayoutChange={setLayout} />
                : <p className="muted">위에서 방 크기를 넣고 ‘들어가는지 비교하기’를 누르면, 그 크기의 방에 가구를 놓아 볼 수 있어요. 방 사진의 바닥 네 모서리까지 찍으면 내 방 사진에도 놓아 볼 수 있어요.</p>}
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

const MIN_SHORT_SIDE = 518 // 서버의 깊이 모델이 쓰는 짧은 변
const MAX_PIXELS = 50_000_000

// 사진 크기를 읽는다(브라우저가 사진의 회전 정보를 적용한 뒤의 크기)
const readSize = (url) => new Promise((resolve, reject) => {
  const img = new Image()
  img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
  img.onerror = reject
  img.src = url
})

// 방 사진 고르기 (F-FUR-01)와 바닥 네 모서리 찍기. 사진은 '사진으로 방 만들기'를 누를 때만 서버로 보낸다
function RoomPhoto({ photo, onPick, error, onError, points, onPointsChange, cornerError }) {
  const fileRef = useRef(null)
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])

  const handlePick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // 같은 파일을 다시 골라도 반응하게
    if (!file) return
    const problem = checkPhoto(file)
    if (problem) { onError(problem); return }
    const url = URL.createObjectURL(file)
    let size
    try {
      size = await readSize(url)
    } catch {
      URL.revokeObjectURL(url)
      onError('사진 파일을 읽을 수 없어요. 다른 사진을 골라 주세요.')
      return
    }
    const sizeProblem = Math.min(size.width, size.height) < MIN_SHORT_SIDE
      ? `사진이 너무 작아요. 짧은 쪽이 ${MIN_SHORT_SIDE}픽셀 이상인 사진을 골라 주세요.`
      : size.width * size.height > MAX_PIXELS ? '사진 화소가 너무 많아요(5천만 화소 이하). 더 작은 사진을 골라 주세요.' : ''
    if (sizeProblem) { URL.revokeObjectURL(url); onError(sizeProblem); return }
    onError('')
    onPick({ file, url, name: file.name, ...size })
  }

  const input = (
    <input ref={fileRef} type="file" className="sr" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
      onChange={handlePick} aria-describedby="pl-photo-help" />
  )
  return (
    <section className="pl-photo" aria-labelledby="pl-photo-title">
      <h2 id="pl-photo-title">방 사진</h2>
      {photo ? (
        <>
          {input}
          <FloorCornerPicker photoUrl={photo.url} points={points} onChange={onPointsChange} error={cornerError} />
          <p id="pl-photo-help" className={error ? 'field-error' : 'muted'} role={error ? 'alert' : undefined}>
            {error || '가구를 놓을 자리에 물건이 있으면 결과가 부정확할 수 있어요. 바닥이 비어 있는 곳을 골라 주세요.'}{' '}
            <button type="button" className="link" onClick={() => fileRef.current?.click()}>다른 사진으로 바꾸기</button>
          </p>
        </>
      ) : (
        <div className="fit-photo">
          <label className={`fit-drop pl-drop${error ? ' has-error' : ''}`}>
            {input}
            <span className="fit-drop-empty"><strong>방 사진 고르기</strong><span>JPG·PNG·WEBP, 10MB 이하</span></span>
          </label>
          <div className="fit-guide">
            <h3>이런 사진이 좋아요</h3>
            <ul>
              <li>가구를 놓을 바닥의 네 모서리가 모두 보이는 사진</li>
              <li>조금 위에서 내려다보며, 비스듬하지 않게 찍은 사진</li>
              <li>놓을 자리가 비어 있고, 밝고 흔들리지 않은 사진</li>
            </ul>
            <p id="pl-photo-help" className={error ? 'field-error' : 'muted'} role={error ? 'alert' : undefined}>
              {error || '사진은 ‘사진으로 방 만들기’를 누를 때만 서버로 보내고, 처리가 끝나면 서버에서 바로 지워요.'}
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

const progressTexts = { PENDING: '요청을 받았어요. 순서를 기다리고 있어요', PROCESSING: '사진 속 방의 깊이를 재고 있어요' }
const requestMessages = {
  busy: '이미 진행 중인 가상 체험(피팅·배치)이 있어요. 끝난 뒤 다시 요청해 주세요.',
  limit: '오늘 사진으로 방 만들기 횟수를 모두 썼어요. 자정(한국 시각)에 다시 쓸 수 있어요. 크기로 만든 방은 계속 쓸 수 있어요.',
  gone: '결과가 만료되었어요. 다시 요청해 주세요.',
  failed: '사진으로 방을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.',
}

// 사진으로 방 만들기 (F-FUR-05 요청 · F-FUR-07 상태 · F-FUR-08 결과 받기)
// 사진, 바닥 네 점, 규격 비교까지 마친 공간 크기로 요청한다. 결과와 방 메시 GLB는 한 번만 받아 onDone으로 넘긴다.
// 방 메시를 받지 못하거나 읽지 못하면 room = null로 넘기고 따로 알리지 않는다(화면은 깊이 지도로 대체 메시를 그린다)
function PhotoRoomRequest({ photo, points, check, option, hasRoom, onPhotoError, onCornerError, onSpaceErrors, onDone }) {
  const work = usePlacementWork()
  const [stage, setStage] = useState('idle') // idle → sending → running → fetching → room
  const [roomProgress, setRoomProgress] = useState({ loaded: 0, total: 0 })
  const [requestKey, setRequestKey] = useState(null)
  const [message, setMessage] = useState('')
  const busy = stage !== 'idle'

  const missing = [
    !photo && '방 사진 고르기',
    photo && points.length < 4 && `바닥 모서리 ${4 - points.length}개 더 찍기`,
    !check && '방 크기 넣고 비교하기',
    !hasSize(option) && '규격 정보가 있는 옵션 고르기',
  ].filter(Boolean)

  const fail = (error) => {
    const e = work.errorOf(error)
    setStage('idle')
    if (e.kind === 'floor') {
      onCornerError(e.message)
      setMessage(`${e.message} 방 크기 칸 아래의 안내를 보고 점이나 크기를 고친 뒤 다시 요청해 주세요.`)
      document.querySelector('.pl-corners')?.scrollIntoView({ block: 'center' })
    } else if (e.kind === 'photo') {
      onPhotoError(e.message)
      setMessage('이 사진은 쓸 수 없어요. 다른 사진을 골라 주세요.')
    } else if (e.kind === 'space') {
      onSpaceErrors(e.fields)
      setMessage('방 크기를 확인해 주세요.')
    } else {
      setMessage(e.message ?? requestMessages[e.kind] ?? requestMessages.failed)
    }
  }

  const handleRequest = async () => {
    if (missing.length || busy) return
    setMessage('')
    setStage('sending')
    try {
      const { requestKey: key } = await work.request({
        file: photo.file, optionId: option.optionId, space: check.space, points, image: { width: photo.width, height: photo.height },
      })
      setRequestKey(key)
      setStage('running')
    } catch (error) {
      fail(error)
    }
  }

  const handleFinish = async ({ status, message: failMessage }) => {
    if (status === 'FAILED') { setStage('idle'); setMessage(failMessage ?? requestMessages.failed); return }
    setStage('fetching')
    try {
      const result = await work.result(requestKey)
      let room = null
      if (result.roomUrl && work.room) {
        setRoomProgress({ loaded: 0, total: 0 })
        setStage('room')
        const buffer = await work.room(result.roomUrl, setRoomProgress)
        if (buffer) {
          try {
            const { readRoomGlb } = await import('../../utils/roomMesh.js')
            room = await readRoomGlb(buffer, { horizontalFovDeg: result.camera.horizontalFovDeg, aspect: result.image.height / result.image.width })
          } catch {
            room = null
          }
        }
      }
      onDone({ result, imageUrl: URL.createObjectURL(photo.file), room })
      setStage('idle')
      setMessage('')
    } catch (error) {
      fail(error)
    }
  }

  return (
    <section className="pl-request" aria-labelledby="pl-request-title">
      <h2 id="pl-request-title">내 방 사진에 놓아 보기</h2>
      <p className="muted">
        서버가 사진 속 방의 깊이와 바닥 위치를 계산해 입체로 만들어요.
        {hasRoom && ' 가구나 옵션만 바꾸는 건 다시 요청하지 않아도 돼요.'}
      </p>
      {missing.length > 0 && !busy && <p className="pl-request-missing">먼저 해 주세요: {missing.join(' · ')}</p>}
      {stage === 'running' && (
        <FittingProgress requestKey={requestKey} readStatus={work.status} onDone={handleFinish} texts={progressTexts} note="보통 30~60초, 최대 120초까지 걸려요." />
      )}
      {stage === 'fetching' && <p className="muted" role="status">결과를 받는 중이에요…</p>}
      {stage === 'room' && <RoomDownload {...roomProgress} />}
      {message && <p className="field-error" role="alert">{message}</p>}
      <button type="button" className="btn" disabled={missing.length > 0 || busy} onClick={handleRequest}>
        {stage === 'sending' ? '보내는 중…' : busy ? '만드는 중…' : hasRoom ? '사진으로 방 다시 만들기' : '사진으로 방 만들기'}
      </button>
    </section>
  )
}

const mb = (bytes) => (bytes / 1e6).toFixed(1)

// 방 메시(16~25MB)를 받는 동안 받은 양을 보여 준다. 전체 크기를 모르면 받은 양만
function RoomDownload({ loaded, total }) {
  return (
    <div className="pl-room-download" role="status">
      <p className="muted">방 입체를 받는 중이에요 · {total ? `${mb(loaded)} / ${mb(total)}MB` : `${mb(loaded)}MB`}</p>
      <progress max={total || undefined} value={total ? loaded : undefined} aria-label="방 입체 받기" />
    </div>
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
